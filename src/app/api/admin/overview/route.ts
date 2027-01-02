import { NextResponse } from "next/server";
import { adminIds, isAdmin } from "@/lib/admin/auth";
import { buildLandingFlow, LANDING_EVENTS } from "@/lib/admin/landingFlow";
import { buildOverview } from "@/lib/admin/overview";
import { ungrantedAlert, ungrantedOrders } from "@/lib/admin/payAlerts";
import { sinceDayFor } from "@/lib/admin/stats";
import { testOrderMatcher } from "@/lib/admin/testPayments";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { customerKeyFor } from "@/lib/tossPay";

export const runtime = "nodejs";
export const maxDuration = 30;
const NO_STORE = { "Cache-Control": "no-store" };

/** 관리자 전용: 요약·상담실·프리미엄/비용 탭에 쓰는 집계. 일부 표가 없어도 있는 만큼만 채워서 줘요. */
export async function GET(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!isAdmin(session.sub, process.env)) return NextResponse.json({ error: "관리자 권한이 없어." }, { status: 403, headers: NO_STORE });
  const cfg = loadDbConfig(process.env);
  if (!cfg) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  const raw = Number(new URL(request.url).searchParams.get("days"));
  const days = [7, 30, 90].includes(raw) ? raw : 30;
  const now = new Date();
  const since = sinceDayFor(days, now);
  // 어제와 비교하려면 기간이 최소 이틀은 필요해서 7일 이상으로 읽어요. 조약돌은 관리자 계정을 빼요.
  const wide = sinceDayFor(Math.max(days, 14), now);
  const admins = adminIds(process.env);
  const budget = Number(process.env.ADMIN_AI_BUDGET_KRW);
  const db = createDb(cfg);
  const soft = <T,>(p: Promise<T>, fallback: T): Promise<T> => p.catch(() => fallback);
  try {
    const [daily, signups, draws, totals, aiRows, coinRows, funnelRows, visitorRows, chatStats, chatUsers, landingEvents, payments] = await Promise.all([
      soft(db.visitDaily(wide), []),
      db.listSignups(`${wide}T00:00:00+09:00`),
      db.listDraws(wide),
      db.tableCounts(),
      soft(db.listAiCost(wide), []),
      soft(db.listCoinLogSince(`${wide}T00:00:00+09:00`, admins), []),
      soft(db.visitFunnel(since), []),
      soft(db.listVisitorsSince(since), { firstDays: [], visits: [] }),
      soft(db.listChatStats(wide), []),
      soft(db.countChatUsersSince(`${since}T00:00:00+09:00`, admins), 0),
      soft<Awaited<ReturnType<typeof db.listVisitEvents>> | null>(db.listVisitEvents(since, LANDING_EVENTS), null),
      soft<Awaited<ReturnType<typeof db.listPaymentTimes>> | null>(db.listPaymentTimes(`${since}T00:00:00+09:00`), null),
    ]);
    const overview = buildOverview({
      days,
      now,
      daily,
      signups,
      draws,
      totals,
      aiRows,
      coinRows,
      funnelRows,
      visitorRows,
      chatStats,
      chatUsers,
      budgetKrw: Number.isFinite(budget) && budget > 0 ? budget : null,
    });
    // 둘 중 하나라도 못 읽으면 0 으로 보이지 않게 흐름표를 비워요
    const landing = landingEvents && payments ? buildLandingFlow(landingEvents, payments, since, testOrderMatcher(process.env)) : null;
    // 결제는 됐는데 조약돌이 안 들어간 주문. 못 읽으면 경고를 만들지 않아요.
    try {
      const recs = await db.listPaymentRecords(`${since}T00:00:00+09:00`);
      const granted = await db.listGrantedOrderIds(recs.filter((r) => !r.canceled_at).map((r) => r.order_id));
      // 탈퇴한 회원의 결제 기록은 조약돌 기록이 함께 지워져서 미지급처럼 보여요. 남아 있는 회원 것만 점검해요.
      // 회원 목록을 못 읽으면 null 로 넘겨 전처럼 모두 점검해요.
      const ids = await db.listUserIds().catch(() => null);
      const secret = process.env.AUTH_SECRET ?? "";
      const memberRefs = ids ? new Set(ids.map((id) => customerKeyFor(id, secret))) : null;
      const alert = ungrantedAlert(ungrantedOrders(recs, granted, now, memberRefs));
      if (alert) overview.alerts = [alert, ...overview.alerts.filter((a) => a.level !== "good")];
    } catch (e) {
      console.error("admin ungranted check failed:", e instanceof Error ? e.message : "unknown");
    }
    return NextResponse.json({ overview, landing }, { headers: NO_STORE });
  } catch (err) {
    console.error("admin overview failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "요약을 불러오지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502, headers: NO_STORE });
  }
}
