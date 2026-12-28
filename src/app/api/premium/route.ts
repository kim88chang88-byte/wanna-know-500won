import { buildLetterFacts } from "@/lib/premium/letterFacts";
import { hasAiKey } from "@/lib/ai/llm";
import { NextResponse } from "next/server";
import { hasEntitlement, ENTITLEMENT_COOKIE } from "@/lib/premium/entitlement";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { requireLogin } from "@/lib/auth/requireLogin";
import { checkUserAiCap } from "@/lib/userAiCap";
import { isPremiumLocked } from "@/lib/premium/config";
import { readingFirstDeep } from "@/lib/hanjaReading";
import { buildPremiumReport, validatePremiumInput } from "@/lib/premium/report";
import { enforceLimits, guardOrigin, takeLimit } from "@/lib/guard";
import { addBookNotes } from "@/lib/ai/bookNotes";
import { addCompatAi } from "@/lib/ai/compatStory";
import { CHAPTER_BATCH_2, CHAPTER_BATCHES, chapterName, hasChapterSpec, rewriteChapters } from "@/lib/ai/bookChapter";
import { abnormalPageNos } from "@/lib/premium/abnormal";
import type { BookSection } from "@/lib/premium/types";
import { isAiDisabled, takeAiBudget } from "@/lib/ai/budget";
import { isAdmin } from "@/lib/admin/auth";
import { enableAdminAiCache } from "@/lib/ai/aiTools";
import { previewBlank } from "@/lib/premium/book/lock";
import { PREVIEW_OPEN_PAGES } from "@/lib/premium/config";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { SAMPLE_CHAPTERS, SAMPLE_NOW } from "@/lib/premium/sampleBook";
import { buildSamplePartner } from "@/lib/premium/samplePartner";

export const maxDuration = 60;

/** 샘플 사주서의 가상 인물 (실제 이용자가 아니에요) */
const SAMPLE_NAME = "달빛";
const SAMPLE_PERSON = { year: 1992, month: 9, day: 18, hour: 21, minute: 30, calendar: "solar", isLeapMonth: false, gender: "female" };
/** 통째로 열어 보여 주는 장: 이용자 미리보기에서는 가려지는 재물·연애 장 */
const SAMPLE_KEYS = ["topic:money", "topic:love"];
const SAMPLE_TOTAL_KEYS = 20;

/** 기둥 글자처럼 한자 그대로 그려야 하는 칸은 바꾸지 않아요. */
const KEEP_HANJA: ReadonlySet<string> = new Set(["pillars", "dayPillar", "full"]);

export async function POST(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "premium", windowMs: 60000, ip: 20, user: 40 }, "요청이 너무 빨라. 잠시 뒤에 다시 시도해 줘."));
  if (denied) return denied;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ code: "bad_request", error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  // 샘플 사주서: 가상 인물(고정 입력) 한 명의 풀이 중 두 장을 통째로 열어서 줘요. 요청 내용은 쓰지 않고, 로그인·AI·비용이 없어요.
  if (typeof raw === "object" && raw !== null && (raw as { sample?: unknown }).sample === true) {
    try {
      const fixed = validatePremiumInput({ ...SAMPLE_PERSON, level: "full", topic: "프리미엄 사주 원국 리포트" });
      if (!fixed.ok) return NextResponse.json({ code: "bad_request", error: "샘플을 만들지 못했어." }, { status: 500 });
      const full = buildPremiumReport(fixed.value, SAMPLE_NOW, "full", fixed.topic, false, fixed.concern, fixed.partner);
      const picked = SAMPLE_KEYS.map((k) => full.book.find((p) => p.key === k)).filter((p): p is NonNullable<typeof p> => !!p);
      // 실제 사주서처럼 장마다 AI 가 쓴 길이의 본문을 보여 줘요. (미리 써 둔 고정 본문이라 열 때마다 비용이 들지 않아요)
      // 사주 vs 현실 비교·'나와 비슷해요' 확인 칸 같은 눌러 보는 칸은 원래 풀이의 것을 그대로 붙여요.
      full.book = picked.map((p, i) => {
        const long = SAMPLE_CHAPTERS[p.key as keyof typeof SAMPLE_CHAPTERS];
        const keep = p.sections.filter((s) => s.reality || (s.checks && s.checks.length > 0));
        return { ...p, no: i + 1, sections: long ? [...long, ...keep] : p.sections };
      });
      full.viewerName = SAMPLE_NAME;
      // 연애운 장에 붙는 '운명의 상대' 카드 (글은 규칙, 사진은 저장된 것만. AI 이미지는 만들지 않아요)
      full.partnerImage = await buildSamplePartner(full, fixed.value, SAMPLE_NAME, SAMPLE_NOW).catch(() => null);
      return NextResponse.json(readingFirstDeep({ report: full, sampleOf: SAMPLE_TOTAL_KEYS }, KEEP_HANJA));
    } catch (err) {
      console.error("premium sample failed:", err instanceof Error ? err.message : "unknown");
      return NextResponse.json({ code: "bad_request", error: "샘플을 만들지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 500 });
    }
  }
  // 두 번째 요청: 나머지 장만 AI 로 다시 써서 받아 가요. (장을 두 번에 나눠야 AI 요청 한도에 안 걸려요)
  // chapterBatch: 2~4 이면 그 묶음의 장만 써서 받아 가요. (1은 첫 요청이라 따로 지정하지 않아요)
  const batchRaw = typeof raw === "object" && raw !== null ? (raw as { chapterBatch?: unknown }).chapterBatch : undefined;
  const batchNo = typeof batchRaw === "number" && Number.isInteger(batchRaw) && batchRaw >= 2 && batchRaw <= CHAPTER_BATCHES.length ? batchRaw : 1;
  // "이 장 다시 받기": 지정한 장만 다시 써서 받아 가요(두 번째 요청과 같은 흐름, 조약돌은 쓰이지 않아요)
  const retryRaw = typeof raw === "object" && raw !== null ? (raw as { retryKeys?: unknown }).retryKeys : undefined;
  const retryKeys = Array.isArray(retryRaw) ? [...new Set(retryRaw.filter((k): k is string => typeof k === "string" && k.length < 30 && hasChapterSpec(k)))].slice(0, 6) : [];
  const second = batchNo >= 2 || retryKeys.length > 0;
  const batchKeys = retryKeys.length > 0 ? retryKeys : CHAPTER_BATCHES[batchNo - 1];
  // 미리 보기 요청: 앞 몇 쪽만 풀이하고 나머지는 서버에서 비워서 내려보내요. (이 값은 내용을 줄이기만 하므로 요청자가 정해도 안전해요)
  const conclusionRaw = typeof raw === "object" && raw !== null ? (raw as { conclusion?: unknown }).conclusion : undefined;
  const conclusion = typeof conclusionRaw === "string" && conclusionRaw.trim() ? conclusionRaw.trim().slice(0, 1400) : null;
  const preview = typeof raw === "object" && raw !== null && (raw as { preview?: unknown }).preview === true;
  // 샘플 미리 보기(preview)는 누구나 볼 수 있지만, 실제 풀이는 로그인한 회원만 받아요.
  if (!preview) {
    const loginNeeded = requireLogin(request);
    if (loginNeeded) return loginNeeded;
  }
  const parsed = validatePremiumInput(raw);
  if (!parsed.ok) return NextResponse.json({ code: "bad_request", error: parsed.error }, { status: 400 });

  if (preview && second) return NextResponse.json({ replaced: {}, chapterNote: "preview", chapterUsage: { in: 0, out: 0, calls: 0 }, aiNotice: false });

  try {
    // 잠금이 켜진 상태(결제 오픈)에서는 서버가 확인한 이용권 쿠키가 있는 요청에만 잠금 없는 전체 풀이를 줘요.
    // 요청 본문의 level 은 "무엇을 보고 싶은지"일 뿐 권한이 아니에요.
    const cookieHeader = request.headers.get("cookie");
    const session = verifySessionToken(readCookie(cookieHeader, SESSION_COOKIE), process.env.AUTH_SECRET);
    const entitled = hasEntitlement(readCookie(cookieHeader, ENTITLEMENT_COOKIE), process.env.AUTH_SECRET, session?.sub ?? null);
    const lock = isPremiumLocked(process.env) && !entitled;
    // 관리자 요청이면 테스트 캐시를 켜요. (같은 입력으로 다시 열어도 AI 비용이 또 들지 않아요)
    const adminCall = isAdmin(session?.sub, process.env);
    if (adminCall) enableAdminAiCache();
    // 다시 받기는 무료지만 AI 비용이 드니, 한 사람이 하루에 누를 수 있는 횟수에 위쪽 한도를 둬요(관리자 제외).
    if (retryKeys.length > 0 && !adminCall) {
      const rl = await takeLimit("premium-retry", `u:${session?.sub ?? "anon"}`, 12, 24 * 60 * 60 * 1000);
      if (!rl.ok) return NextResponse.json({ code: "retry_cap", error: "오늘은 다시 받기를 많이 했어. 내일 다시 눌러 줘 ❄️" }, { status: 429 });
    }
    // 관리자는 서버 전체 하루 AI 한도(AI_DAILY_CAP)에 막히지 않아요. 비상 차단(AI_DISABLED)만 그대로 지켜요.
    const aiBudget = (db: Parameters<typeof takeAiBudget>[1]) => (adminCall ? Promise.resolve(isAiDisabled(process.env) ? ("disabled" as const) : ("ok" as const)) : takeAiBudget(process.env, db));
    // PREMIUM_AI_GATE=true 이면 AI 장 풀이(비용이 드는 부분)는 이용권이 있거나 관리자(ADMIN_USER_IDS)인 요청에만 줘요. 꺼 두면 지금처럼 모두에게 줘요.
    const aiGated = process.env.PREMIUM_AI_GATE?.trim().toLowerCase() === "true" && !entitled && !isAdmin(session?.sub, process.env);
    // 책 한 권(첫 요청)당 한 번만 세요. 한 사람이 하루에 여러 권을 만들어 서버 전체 상한을 혼자 쓰지 못하게 해요.
    if (!preview && !second && !aiGated && hasAiKey() && parsed.level === "full") {
      const capped = await checkUserAiCap(request, "premium");
      if (capped) return capped;
    }
    const report = buildPremiumReport(parsed.value, new Date(), parsed.level, parsed.topic, lock, parsed.concern, parsed.partner);
    // 프리미엄(전체) 리포트에는 쪽마다 AI 가 쓴 '도리의 한 줄'을 붙이고, 재물운 장은 AI 가 이 사람 이야기로 다시 써요.
    // 키가 없거나 한도를 넘거나 실패하면 그 부분만 빠지고 기존 풀이가 그대로 나가요.
    // 다른 사람의 풀이를 볼 때는 그 사람 이름(또는 이름 없음)으로 불러요. 값은 chapterName 이 걸러 줘요.
    const callAsRaw = typeof raw === "object" && raw !== null ? (raw as { callAs?: unknown }).callAs : undefined;
    const callNick = typeof callAsRaw === "string" ? callAsRaw : session?.nick;
    report.viewerName = chapterName(callNick);
    let chapterNote = "skip";
    let chapterReplaced: Record<number, BookSection[]> = {};
    const usage = { in: 0, out: 0, calls: 0 };
    // 미리 보기(preview)는 AI 를 쓰지 않고 계산한 풀이만으로 바로 만들어요. (몇 초 안에 열리고 AI 비용도 안 들어요)
    if (!preview && parsed.level === "full" && report.book.length > 0 && hasAiKey() && !aiGated) {
      const dbCfg = loadDbConfig(process.env);
      const db = dbCfg ? createDb(dbCfg) : null;
      const book0 = report.book;
      const letterFacts = parsed.partner ? null : buildLetterFacts(report, parsed.value.year, new Date(Date.now() + 9 * 3600_000).getUTCFullYear());
      // 미리 보기는 열려 있는 쪽만 AI 로 써요. (가려질 쪽에는 AI 비용을 쓰지 않아요)
      const openKeys = new Set(book0.filter((p) => p.no < PREVIEW_OPEN_PAGES).map((p) => p.key));
      const notesJob = (async () => {
        if (second) return book0;
        try {
          const gate = await aiBudget(db);
          if (gate === "ok") {
            if (!preview) return await addBookNotes(book0, { kind: parsed.partner ? "compat" : "personal", concern: parsed.concern, name: chapterName(callNick), letter: letterFacts });
            const head = book0.filter((p) => p.no < PREVIEW_OPEN_PAGES);
            const done = await addBookNotes(head, { kind: parsed.partner ? "compat" : "personal", concern: parsed.concern, name: chapterName(callNick), letter: letterFacts });
            return book0.map((p) => done.find((d) => d.no === p.no) ?? p);
          }
        } catch (err) {
          console.error("book notes failed:", err instanceof Error ? err.message : "unknown");
        }
        return book0;
      })();
      const chapterJob = (async () => {
        if (parsed.partner) return null;
        try {
          const gate = await aiBudget(db);
          if (gate !== "ok") return null;
          return await rewriteChapters(book0, { keys: batchKeys.filter((k) => !preview || openKeys.has(k)), name: chapterName(callNick), concern: parsed.concern, conclusion, onUsage: (u) => { usage.in += u.input; usage.out += u.output; usage.calls++; } });
        } catch (err) {
          console.error("book chapter failed:", err instanceof Error ? err.message : "unknown");
          return null;
        }
      })();
      const [withNotes, chapter] = await Promise.all([notesJob, chapterJob]);
      report.book = withNotes;
      if (chapter) {
        chapterNote = chapter.note;
        if (chapter.note.includes("fail")) console.error("book chapters:", chapter.note.slice(0, 300));
        const rep = chapter.replaced;
        chapterReplaced = rep;
        if (Object.keys(rep).length > 0) report.book = report.book.map((p) => (rep[p.no] ? { ...p, sections: rep[p.no] } : p));
      }
    }
    // 둘의 궁합(1,000원): AI 가 두 사람 이야기로 한 번에 다시 써요. (비용 한도·이용권 규칙은 프리미엄과 같아요. 실패하면 규칙 문장이 그대로 나가요)
    if (parsed.partner && parsed.level !== "full" && report.compat && hasAiKey() && !aiGated && !second) {
      try {
        const dbCfg2 = loadDbConfig(process.env);
        const gate2 = await aiBudget(dbCfg2 ? createDb(dbCfg2) : null);
        if (gate2 === "ok") {
          const pn = typeof raw === "object" && raw !== null ? (raw as { partnerName?: unknown }).partnerName : undefined;
          // eslint-disable-next-line no-control-regex
          const partnerName = typeof pn === "string" ? pn.replace(/[\u0000-\u001f<>{}]/g, "").trim().slice(0, 12) || null : null;
          report.compat = await addCompatAi(report.compat, { concern: parsed.concern, names: { me: chapterName(callNick), partner: partnerName }, onUsage: (u) => { usage.in += u.input; usage.out += u.output; usage.calls++; } });
        }
      } catch (err) {
        console.error("compat ai failed:", err instanceof Error ? err.message : "unknown");
      }
    }
    if (preview && parsed.level === "full") {
      report.book = previewBlank(report.book, PREVIEW_OPEN_PAGES);
      // 가려진 쪽의 그림·표에 쓰이는 계산 값도 함께 비워요.
      report.yongsin = [];
      report.gilsin = [];
      report.hyungsin = [];
      report.summary = "";
      report.daeun = null;
      report.concern = null;
    }
    // 프리미엄(개인) 리포트인데 AI 장 풀이를 하나도 못 받았거나 일부 실패했으면 안내 문구를 띄워요.
    const aiDown = !preview && !aiGated && parsed.level === "full" && !parsed.partner && !lock && (chapterNote === "skip" || chapterNote.includes("fail"));
    // 비정상 풀이 표시: AI 가 써야 하는 장인데 기본 글이 그대로 나갔거나 너무 짧으면 쪽 번호를 알려요.
    const aiExpected = !preview && !aiGated && parsed.level === "full" && !parsed.partner && !lock;
    const abnormalPages = aiExpected ? abnormalPageNos(report.book, chapterNote === "skip" && batchNo === 1 && retryKeys.length === 0 && hasAiKey() ? CHAPTER_BATCHES.flat() : batchKeys, chapterReplaced, hasChapterSpec) : [];
    const abnormalNote = adminCall && aiExpected && (abnormalPages.length > 0 || chapterNote.includes("fail")) ? chapterNote.slice(0, 600) : undefined;
    if (second) {
      // 두 번째 요청은 새로 쓴 장의 본문만 돌려줘요.
      const replaced: Record<number, unknown> = {};
      const base = buildPremiumReport(parsed.value, new Date(), parsed.level, parsed.topic, lock, parsed.concern, parsed.partner).book;
      report.book.forEach((p, i) => {
        if (batchKeys.includes(p.key) && JSON.stringify(p.sections) !== JSON.stringify(base[i]?.sections)) replaced[p.no] = p.sections;
      });
      return NextResponse.json(readingFirstDeep({ replaced, chapterNote, chapterUsage: usage, aiNotice: aiDown, abnormalPages, abnormalNote }, KEEP_HANJA));
    }
    const pendingChapters = !preview && chapterNote !== "skip" && !parsed.partner && parsed.level === "full" && !lock ? CHAPTER_BATCH_2 : [];
    return NextResponse.json(readingFirstDeep({ report, chapterNote, chapterUsage: usage, pendingChapters, aiNotice: aiDown, abnormalPages, abnormalNote, aiGated: aiGated && parsed.level === "full" && !parsed.partner }, KEEP_HANJA));
  } catch (err) {
    // 없는 날짜(예: 윤달이 없는 해의 윤달)처럼 계산할 수 없는 입력이에요.
    console.error("premium report failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { code: "bad_request", error: "입력한 날짜로는 리포트를 만들 수 없어. 생년월일(음력·윤달 포함, 궁합이면 상대방 것도)을 다시 확인해 줘." },
      { status: 400 },
    );
  }
}
