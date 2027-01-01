import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { isSrcLabel, SRC_COOKIE } from "@/lib/visitTrack";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { notifyOps } from "@/lib/payAlert";
import { coinsFor, confirmPayment, customerKeyFor, fetchPayment, grantChunks, grantRef, PAY_PRICES, paymentMatches, productFromOrderId, tossConfig, TOSS_KIND } from "@/lib/tossPay";

export const runtime = "nodejs";

const PAYMENT_KEY_RE = /^[A-Za-z0-9_-]{1,200}$/;

/**
 * 결제창에서 돌아온 뒤 결제를 승인하고 조약돌을 지급해요. (테스트 단계, 기본 꺼짐)
 * 1) 주문 번호에서 상품을 알아내고, 화면이 보낸 금액이 서버 가격표와 같은지 확인
 * 2) 토스에 승인 요청 → 응답이 "이 주문 · 이 금액 · 승인 완료"인지 다시 확인
 * 3) 주문 번호당 한 번만 지급(같은 요청이 다시 와도 두 번 주지 않아요)
 * 승인은 됐는데 지급에서 오류가 나면 같은 요청을 다시 보내도 안전해요. 이미 승인된 결제를 다시 조회해서 이어 가요.
 */
export async function POST(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "toss-confirm", windowMs: 60_000, ip: 20, user: 10 }));
  if (denied) return denied;
  const headers = { "Cache-Control": "no-store" };

  const config = tossConfig();
  if (!config) return NextResponse.json({ error: "disabled" }, { status: 404, headers });

  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "login" }, { status: 401, headers });

  const body = (await request.json().catch(() => null)) as { paymentKey?: unknown; orderId?: unknown; amount?: unknown } | null;
  const product = productFromOrderId(body?.orderId);
  const paymentKey = typeof body?.paymentKey === "string" && PAYMENT_KEY_RE.test(body.paymentKey) ? body.paymentKey : null;
  if (!product || !paymentKey || typeof body?.orderId !== "string" || Number(body?.amount) !== PAY_PRICES[product]) {
    return NextResponse.json({ error: "bad" }, { status: 400, headers });
  }
  const orderId = body.orderId;

  const dbConfig = loadDbConfig(process.env);
  if (!dbConfig) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  const db = createDb(dbConfig);

  try {
    let result = await confirmPayment(fetch, config.secretKey, { paymentKey, orderId, amount: PAY_PRICES[product] });
    // 이미 승인된 결제(새로고침·재시도)는 조회해서 이어 가요.
    if (!result.ok && result.code === "ALREADY_PROCESSED_PAYMENT") result = await fetchPayment(fetch, config.secretKey, paymentKey);
    if (!result.ok) return NextResponse.json({ error: "toss", code: result.code, message: result.message }, { status: result.status >= 500 ? 502 : 400, headers });
    if (!paymentMatches(result.payment, orderId, product)) {
      // 돈이 승인됐는데 주문과 안 맞는 경우예요. 자동 지급하지 않고 기록만 남겨서 사람이 확인해요.
      console.error("toss-confirm mismatch:", orderId);
      await notifyOps(`[도유사주] 결제 승인됐는데 주문과 안 맞아요. 확인이 필요해요. 주문 ${orderId}`);
      return NextResponse.json({ error: "mismatch" }, { status: 400, headers });
    }

    await db.ensureUser(session.sub, session.nick);
    // 법령상 보관해야 하는 결제 기록. 탈퇴해도 남고, 기록에 실패해도 결제와 지급은 막지 않아요.
    try {
      await db.recordPayment(orderId, customerKeyFor(session.sub, process.env.AUTH_SECRET ?? ""), product, PAY_PRICES[product]);
    } catch (e) {
      console.error("pay-record failed:", orderId, e instanceof Error ? e.message : "unknown");
    }
    // 관리자 "경로별 결제" 집계용으로 이 주문이 온 경로 이름표를 적어 둬요. 실패해도 결제와 지급은 막지 않아요.
    try {
      const src = readCookie(request.headers.get("cookie"), SRC_COOKIE);
      if (isSrcLabel(src)) await db.recordPaymentSource(orderId, src);
    } catch (e) {
      console.error("pay-src failed:", orderId, e instanceof Error ? e.message : "unknown");
    }
    let balance = 0;
    let firstGrant = false;
    const chunks = grantChunks(coinsFor(product));
    for (let i = 0; i < chunks.length; i++) {
      const g = await db.grantCoin(session.sub, TOSS_KIND, grantRef(orderId, i), chunks[i]);
      if (g.balance > 0) balance = g.balance;
      if (i === 0 && g.granted) firstGrant = true;
    }
    if (firstGrant) await notifyOps(`[도유사주] 새 결제 ${PAY_PRICES[product].toLocaleString("ko-KR")}원 (${product}) · 주문 ${orderId}`);
    if (balance === 0) balance = await db.getCoins(session.sub);
    return NextResponse.json({ ok: true, coins: coinsFor(product), balance }, { headers });
  } catch (err) {
    // 승인 후 지급 오류일 수 있어요. 주문 번호를 남겨 두면 같은 요청을 다시 보내거나 직접 확인할 수 있어요.
    console.error("toss-confirm failed:", orderId, err instanceof Error ? err.message : "unknown");
    await notifyOps(`[도유사주] 결제 승인 뒤 지급 중 오류예요. 고객이 새로고침하면 복구돼요. 주문 ${orderId}`);
    return NextResponse.json({ error: "unavailable", retry: true }, { status: 503, headers });
  }
}
