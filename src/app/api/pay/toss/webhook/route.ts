import { NextResponse } from "next/server";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { notifyOps } from "@/lib/payAlert";
import { canceledEventFrom, fetchPayment, paymentCanceled, tossConfig } from "@/lib/tossPay";

export const runtime = "nodejs";

/**
 * 토스 웹훅(결제 상태 변경 알림). 기본 꺼짐 — 결제 연동이 꺼져 있으면 404.
 * 웹훅에는 서명이 없어서 본문을 믿지 않아요. 알림이 오면 시크릿 키로 토스에 결제를 다시 조회해서
 * "이 주문이 전체 취소됨"이 확인될 때만 그 주문으로 지급한 조약돌을 한 번 회수해요.
 * 토스는 200 이 아니면 몇 번 더 보내 줘요. 처리할 게 없는 알림도 200 으로 답해요.
 */
export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const config = tossConfig();
  if (!config) return NextResponse.json({ error: "disabled" }, { status: 404, headers });

  const body = await request.json().catch(() => null);
  const ev = canceledEventFrom(body);
  if (!ev) return NextResponse.json({ ok: true, ignored: true }, { headers });

  const dbConfig = loadDbConfig(process.env);
  if (!dbConfig) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });

  try {
    const result = await fetchPayment(fetch, config.secretKey, ev.paymentKey);
    if (!result.ok) return NextResponse.json({ error: "lookup" }, { status: result.status >= 500 ? 502 : 400, headers });
    if (!paymentCanceled(result.payment, ev.orderId)) return NextResponse.json({ ok: true, ignored: true }, { headers });

    const db = createDb(dbConfig);
    try {
      await db.markPaymentCanceled(ev.orderId);
    } catch (e) {
      console.error("pay-record cancel mark failed:", ev.orderId, e instanceof Error ? e.message : "unknown");
    }
    const r = await db.revokeOrderCoins(ev.orderId);
    await notifyOps(`[도유사주] 결제 취소(환불) 확인 · 주문 ${ev.orderId} · 회수 ${r?.taken ?? 0}/${r?.granted ?? 0}개`);
    // 잔액이 모자라 다 못 뺀 경우는 사람이 확인할 수 있게 주문 번호를 남겨요.
    if (r && r.taken < r.granted) console.error("toss-webhook shortfall:", ev.orderId, `granted=${r.granted} taken=${r.taken}`);
    return NextResponse.json({ ok: true, revoked: r?.taken ?? 0 }, { headers });
  } catch (err) {
    console.error("toss-webhook failed:", ev.orderId, err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}
