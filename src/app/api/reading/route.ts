import { hasAiKey } from "@/lib/ai/llm";
import { requireLogin } from "@/lib/auth/requireLogin";
import { NextResponse } from "next/server";
import { takeAiBudget } from "@/lib/ai/budget";
import { enableAdminAiCache } from "@/lib/ai/aiTools";
import { isAdmin } from "@/lib/admin/auth";
import { buildCoreFacts, factsNowFor } from "@/lib/ai/coreFacts";
import { kstToday } from "@/lib/ai/dailyFacts";
import { interpretDetail } from "@/lib/ai/detail";
import { interpretSaju, ReadingUnavailableError } from "@/lib/ai/interpret";
import { hasEntitlement, issueEntitlement, ENTITLEMENT_COOKIE } from "@/lib/premium/entitlement";
import { isPremiumLocked } from "@/lib/premium/config";
import { isCompatFortune } from "@/lib/premium/compat";
import { readingCoinCost } from "@/lib/spendPlan";
import { normalizeTopic, toPublicReading, type PublicReading } from "@/lib/ai/reading";
import { monthKeyOf } from "@/lib/daily/monthly";
import { situationOf } from "@/lib/daily/situation";
import { hasConcern, parseConcern } from "@/lib/concerns";
import { ageBand } from "@/lib/profile";
import { isSecretValid, readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { releaseReservation, reserveCoins, reserveDraw, type Reservation } from "@/lib/reserve";
import { checkUserAiCap } from "@/lib/userAiCap";
import { FREE_PER_DAY, isDailyLimitEnforced } from "@/lib/db/config";
import { createDb, loadDbConfig, type DrawCounts } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { adjustNote, boundaryNote, resolveBirth, type BirthAdjust } from "@/lib/saju/birthPlace";
import { calculateSaju } from "@/lib/saju/calculate";
import { SajuInputError } from "@/lib/saju/errors";
import type { BirthInput, SajuChart } from "@/lib/saju/types";

// 풀이(AI 호출)는 오래 걸릴 수 있어서 배포 환경(Vercel)의 함수 제한 시간을 늘려 둬요.
export const maxDuration = 60;

type ReadingStatus = "ok" | "unavailable" | "failed";

/** 글 속에서 부를 이름. 글자·숫자·공백만 남기고 10자까지만 써요. (닉네임은 이용자가 정한 값이라 지시문처럼 쓰이지 않게 걸러요) */
function callName(nick: string | undefined | null): string | null {
  const raw = (nick ?? "").replace(/\([^)]*\)/g, " ").trim() || (nick ?? ""); // "장유안(자녀)" → "장유안"
  const t = raw.replace(/[^0-9A-Za-z가-힣 ]/g, "").trim().slice(0, 10);
  return t || null;
}

export async function POST(request: Request) {
  // 운세 뽑기는 로그인한 회원만 쓸 수 있어요.
  const loginNeeded = guardOrigin(request) ?? requireLogin(request);
  if (loginNeeded) return loginNeeded;
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "reading", windowMs: 60000, ip: 6, user: 12 }, "뽑기가 너무 빨라. 잠시 뒤에 다시 시도해 줘."));
  if (denied) return denied;

  let body: (BirthInput & { topic?: unknown; concern?: unknown; saveProfile?: unknown; shareConcern?: unknown; premium?: unknown; bonus?: unknown; callAs?: unknown }) | null;
  try {
    body = (await request.json()) as BirthInput & { topic?: unknown; concern?: unknown; saveProfile?: unknown; shareConcern?: unknown; premium?: unknown; bonus?: unknown; callAs?: unknown };
  } catch {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  const { topic: rawTopic, concern: rawConcern, saveProfile, shareConcern, premium: rawPremium, bonus: rawBonus, callAs: rawCallAs, ...input } = body;
  // 프리미엄 책은 "긴 풀이"(요약하자면·접이식)를 화면에 쓰지 않아서, 그 호출 4번은 건너뛰어 비용을 아껴요.
  const skipDetail = rawPremium === true;
  const concern = parseConcern(rawConcern);

  // 로그인한 회원이고 DB 가 연결되어 있으면, 뽑기 횟수를 서버에서 세요. (아니면 브라우저 카운터만 써요)
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (session && isAdmin(session.sub, process.env)) enableAdminAiCache();
  const dbConfig = loadDbConfig(process.env);
  const db = dbConfig ? createDb(dbConfig) : null;
  const userId = session && db ? session.sub : null;
  // 한 사람이 하루에 부를 수 있는 일반 풀이 수 (프리미엄·궁합은 조약돌로 막고, 책 쓰기는 /api/premium 에서 따로 세요)
  if (rawPremium !== true) {
    const capped = await checkUserAiCap(request, "normal");
    if (capped) return capped;
  }
  let counts: DrawCounts | null = null;
  let useCoin = false;
  // 궁합(1,000원)은 조약돌 2개, 그 밖의 뽑기는 1개
  const isCompat = rawPremium === true && typeof rawTopic === "string" && isCompatFortune(rawTopic);
  const coinCost = readingCoinCost(rawPremium === true, isCompat);
  // 프리미엄(종합 사주·둘의 궁합)은 무료·보너스 뽑기로는 볼 수 없고 조약돌로만 열어요.
  const coinsOnly = rawPremium === true;
  if (userId && db) {
    try {
      counts = await db.getCounts(userId);
    } catch (err) {
      // DB 가 잠깐 안 되어도 서비스는 계속돼요. (횟수 제한만 건너뛰어요)
      console.error("getCounts failed:", err instanceof Error ? err.message : "unknown");
    }
    // 프리미엄은 조약돌로만 열어요. (조약돌이 모자라거나 확인이 안 되면 항상 막아요)
    if (coinsOnly) {
      let coins = 0;
      try {
        coins = await db.getCoins(userId);
      } catch {
        // 조약돌 조회가 안 되면 프리미엄은 열지 않아요.
      }
      if (coins >= coinCost) {
        useCoin = true;
      } else {
        return NextResponse.json(
          { error: `${isCompat ? "둘의 궁합" : "프리미엄 종합 사주"}는 조약돌 ${coinCost}개(${(coinCost * 500).toLocaleString("ko-KR")}원)로만 볼 수 있어. 조약돌을 충전해 줘.`, code: "coin_needed", counts },
          { status: 402 },
        );
      }
    } else if (counts && counts.today >= FREE_PER_DAY + (rawBonus === true ? 1 : 0)) {
      // 오늘 무료를 다 썼다면, 가지고 있는 조약돌을 써서 뽑아요. (무료가 항상 먼저예요) 풀이가 실제로 나간 뒤에 차감해요.
      // 조약돌이 모자랄 때만, 무료 횟수 강제가 켜져 있으면 막고 꺼져 있으면(베타) 그대로 보여 줘요.
      let coins = 0;
      try {
        coins = await db.getCoins(userId);
      } catch {
        // 코인 기능이 아직 꺼져 있거나 DB 가 잠깐 안 되면 기존 안내로 돌아가요.
      }
      if (coins >= coinCost) {
        useCoin = true;
      } else if (isDailyLimitEnforced(process.env)) {
        return NextResponse.json(
          { error: "오늘의 무료 뽑기는 이미 사용했어. 결제는 아직 준비 중이야. 내일 다시 만나 ❄️", code: "free_used", counts },
          { status: 402 },
        );
      }
    }
  }

  // 회원 등록 확인은 AI 풀이를 기다리는 동안 미리 해 둬요. (이미 있으면 아무 일도 없는 요청이라 안전해요. 실패하면 저장할 때 한 번 더 시도해요)
  const ensuredEarly: Promise<boolean> | null = db && userId
    ? db.ensureUser(userId, session?.nick).then(() => true, () => false)
    : null;
  const ensureUserOnce = async () => {
    if (!db || !userId) return;
    if (ensuredEarly && (await ensuredEarly)) return;
    await db.ensureUser(userId, session?.nick);
  };

  // TODO: 결제 확인(500원)을 통과한 요청만 전체 풀이를 주도록 연결. 지금은 항상 무료 공개 범위만 내려가요.

  // 출생지 보정: 보정한 입력으로 계산하고, 저장용 input 에는 birthPlace 를 넣지 않아요.
  const resolved = resolveBirth(input as BirthInput);
  const birthAdjust: BirthAdjust | null = resolved.adjust;
  const profileInput = { ...(input as BirthInput) };
  delete profileInput.birthPlace;
  delete profileInput.lateZi;
  let chart: SajuChart;
  try {
    chart = calculateSaju(resolved.input);
  } catch (err) {
    if (err instanceof SajuInputError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("calculateSaju failed", err);
    return NextResponse.json({ error: "사주 계산 중 오류가 발생했어." }, { status: 500 });
  }

  // 풀이를 만들기 전에 먼저 차감(예약)해요. 같은 요청을 동시에 여러 번 보내도 잔액·무료 횟수만큼만 통과해요.
  // 풀이가 실패하면 아래에서 되돌려요. (입력 오류로 막힌 요청은 여기까지 오지 않아서 차감되지 않아요)
  let reservation: Reservation = { kind: "none" };
  if (userId && db) {
    if (useCoin) {
      const r = await reserveCoins(db, userId, coinCost);
      if (!r.ok) {
        if (r.reason === "error") return NextResponse.json({ error: "지금은 조약돌을 확인하지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 503 });
        return NextResponse.json(
          coinsOnly
            ? { error: `${isCompat ? "둘의 궁합" : "프리미엄 종합 사주"}는 조약돌 ${coinCost}개(${(coinCost * 500).toLocaleString("ko-KR")}원)로만 볼 수 있어. 조약돌을 충전해 줘.`, code: "coin_needed", counts }
            : { error: "오늘의 무료 뽑기는 이미 사용했어. 결제는 아직 준비 중이야. 내일 다시 만나 ❄️", code: "free_used", counts },
          { status: 402 },
        );
      }
      reservation = r.reservation;
    } else if (counts && !coinsOnly) {
      await ensureUserOnce().catch(() => undefined); // 뽑기 기록은 회원이 먼저 있어야 해서
      const limit = isDailyLimitEnforced(process.env) ? FREE_PER_DAY + (rawBonus === true ? 1 : 0) : null;
      const r = await reserveDraw(db, userId, normalizeTopic(rawTopic), limit);
      if (!r.ok) {
        return NextResponse.json({ error: "오늘의 무료 뽑기는 이미 사용했어. 결제는 아직 준비 중이야. 내일 다시 만나 ❄️", code: "free_used", counts }, { status: 402 });
      }
      reservation = r.reservation;
    }
  }

  // 이용자가 직접 동의(선택)한 경우에만 저장해요. 둘 다 풀이와 별개라서, 저장이 실패해도 풀이는 그대로 나가요.
  //  - saveProfile: 로그인한 회원의 생년월일시를 기억 (다음부터 다시 입력하지 않게)
  //  - shareConcern: 고민 내용을 통계에 사용 (로그인 여부와 상관없이, 나이대·성별만 함께 남김)
  let profileSaved = false;
  if (db && userId && saveProfile === true) {
    try {
      await ensureUserOnce();
      await db.upsertProfile(userId, { ...profileInput, hour: input.hour ?? null, minute: input.hour == null ? null : (input.minute ?? 0), isLeapMonth: input.calendar === "lunar" && input.isLeapMonth === true });
      profileSaved = true;
    } catch (err) {
      console.error("upsertProfile failed:", err instanceof Error ? err.message : "unknown");
    }
  }
  if (db && shareConcern === true && hasConcern(concern)) {
    try {
      if (userId) await ensureUserOnce();
      await db.recordConcern({ userId, topic: normalizeTopic(rawTopic), concern, gender: input.gender, ageBand: ageBand(input.year) });
    } catch (err) {
      console.error("recordConcern failed:", err instanceof Error ? err.message : "unknown");
    }
  }

  // 풀이가 실패해도 계산된 명식은 돌려줘서, 화면이 완전히 비지 않게 해요.
  let reading: PublicReading | null = null;
  let readingStatus: ReadingStatus = "ok";
  let detailInfo: string | null = null;
  // 비정상 풀이: AI 키가 있는데 AI 풀이를 못 받은 경우(호출 실패·한도 초과·긴 글 실패). 궁합과 프리미엄 본문은 따로 표시해요.
  let abnormal = false;
  const compatTopic = typeof rawTopic === "string" && rawTopic.includes("궁합");
  try {
    // 둘의 궁합은 /api/premium 에서 AI 가 한 번에 써요. 여기서는 AI 를 따로 부르지 않아요. (뽑기 횟수는 그대로 세요)
    if (typeof rawTopic === "string" && rawTopic.includes("궁합")) throw new ReadingUnavailableError();
    // "이번 달 운세"와 "상황 골라 뽑기"는 화면에서 계산해 보여줘서 AI 를 부르지 않아요. (뽑기 횟수는 그대로 세요)
    if (monthKeyOf(rawTopic) || situationOf(rawTopic)) throw new ReadingUnavailableError();
    // 키가 있을 때만 비용 한도를 확인해요. 한도를 넘었거나 비상 차단 중이면 AI 한마디만 빼고 사주 리포트는 그대로 나가요.
    if (hasAiKey()) {
      const gate = await takeAiBudget(process.env, db);
      if (gate !== "ok") {
        if (gate === "cap") console.warn("AI daily cap reached");
        abnormal = !compatTopic;
        throw new ReadingUnavailableError();
      }
    }
    // 오늘의 일진과 사주 핵심(신강/신약·용신 등)을 더해 풀이의 근거를 풍부하게 해요. 계산이 실패해도 풀이는 기본 재료로 나가요.
    const now = new Date();
    const topic = normalizeTopic(rawTopic);
    // 신년운은 "올해"가 2027년이라, 세운·월운을 2027년 기준으로 계산해서 넘겨요.
    const factsNow = factsNowFor(topic, now);
    const extra = { today: kstToday(now), core: buildCoreFacts(input, factsNow) };
    // 긴 "요약하자면" 글은 같은 시간에 따로 써요. 한도를 한 번 더 쓰고, 실패해도 풀이는 그대로 나가요.
    const detailGate = skipDetail ? "premium" : await takeAiBudget(process.env, db);
    let detailStatus = detailGate === "ok" ? "ok" : `skipped:${detailGate}`;
    const detailPromise = detailGate === "ok"
      ? interpretDetail(chart, { topic, gender: input.gender, concern, extra: { ...extra, core: buildCoreFacts(input, factsNow, true), name: callName(typeof rawCallAs === "string" ? rawCallAs : session?.nick) } }).catch((err) => {
          console.error("interpretDetail failed:", err instanceof Error ? err.message : "unknown");
          detailStatus = err instanceof Error ? err.message.slice(0, 160) : "failed";
          return null;
        })
      : Promise.resolve(null);
    const [full, detail] = await Promise.all([interpretSaju(chart, { topic, gender: input.gender, concern, extra }), detailPromise]);
    // 세 지표의 풀이 문장은 베타(잠금 꺼짐)에서는 열어 두고, 결제를 연 뒤(PREMIUM_LOCK)에는 이용권이 있는 요청에만 열어요.
    const cookieHeader = request.headers.get("cookie");
    const entitled = hasEntitlement(readCookie(cookieHeader, ENTITLEMENT_COOKIE), process.env.AUTH_SECRET, session?.sub ?? null);
    reading = toPublicReading(full, "free", !isPremiumLocked(process.env) || entitled);
    if (detailGate === "ok" && !detail && !skipDetail) abnormal = true;
    detailInfo = detail?.warn ? `partial:${detail.warn}` : detailStatus;
    if (detail) reading = { ...reading, ...(detail.story ? { story: detail.story } : {}), folds: detail.folds, heads: detail.heads };
  } catch (err) {
    if (err instanceof ReadingUnavailableError) {
      readingStatus = "unavailable";
    } else {
      readingStatus = "failed";
      abnormal = !compatTopic && hasAiKey();
      console.error("interpretSaju failed:", err instanceof Error ? err.message : "unknown");
    }
  }

  // 뽑기 1회로 기록하는 경우:
  //  - AI 한마디가 정상으로 나갔을 때
  //  - AI 키가 없어서 한마디를 아예 안 쓰는 상태(unavailable)일 때: 이때는 사주 리포트가 서비스 본체라서 그대로 센다
  // AI 호출이 일시적으로 실패한 요청(failed)은 세지 않아요.
  // 비정상 풀이는 세지 않아요(다시 받기는 무료).
  const countable = !abnormal && (readingStatus === "unavailable" || (readingStatus === "ok" && reading !== null));
  if (userId && db && !countable) {
    // 풀이가 나가지 못했어요: 먼저 차감한 조약돌·무료 뽑기 자리를 되돌려요.
    await releaseReservation(db, userId, reservation);
  }
  if (userId && db && countable) {
    // 옛 방식(DB 함수가 아직 없을 때)에서만 풀이 뒤에 조약돌을 차감해요.
    const spend = useCoin && reservation.kind === "legacy"
      ? (async () => {
          for (let i = 0; i < coinCost; i++) await db.spendCoin(userId);
        })().catch((err) => {
          console.error("spendCoin failed:", err instanceof Error ? err.message : "unknown");
        })
      : null;
    try {
      await ensureUserOnce();
      // 조약돌로 연 프리미엄은 오늘의 무료 뽑기를 쓴 것으로 세지 않아요. (무료 뽑기 자리는 위에서 이미 기록했어요)
      if (!coinsOnly && reservation.kind !== "draw") await db.recordDraw(userId, normalizeTopic(rawTopic));
      // 초대받은 친구의 첫 풀이라면 두 사람에게 코인을 지급해요. (코드를 입력하지 않았거나 이미 받았으면 아무 일도 없어요)
      try {
        await db.completeReferral(userId);
      } catch (err) {
        console.error("completeReferral failed:", err instanceof Error ? err.message : "unknown");
      }
      counts = counts ? { today: counts.today + 1, month: counts.month + 1 } : null;
    } catch (err) {
      console.error("recordDraw failed:", err instanceof Error ? err.message : "unknown");
    }
    if (spend) await spend;
  }

  const res = NextResponse.json({ chart, reading, readingStatus, abnormal, detailInfo, counts, profileSaved, birthAdjust, birthAdjustNote: birthAdjust ? adjustNote(birthAdjust) : null, boundaryNote: boundaryNote(input as BirthInput) });
  // 조약돌을 내고 연 프리미엄·궁합이면, 이 회원에게만 2시간 동안 /api/premium 의 AI 장 풀이를 열어 주는 이용권을 내려요.
  const secret = process.env.AUTH_SECRET;
  if (userId && coinsOnly && countable && reservation.kind !== "none" && isSecretValid(secret)) {
    const ref = reservation.kind === "coin" ? reservation.ref : "legacy";
    res.cookies.set(ENTITLEMENT_COOKIE, issueEntitlement({ sub: userId, ref, exp: Math.floor(Date.now() / 1000) + 2 * 60 * 60 }, secret), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 2 * 60 * 60,
    });
  }
  return res;
}

