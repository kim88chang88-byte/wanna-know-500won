import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { customerKeyFor, newOrderId, PAY_NAMES, parseTossProduct, PAY_PRICES, tossConfig } from "@/lib/tossPay";
import { payKeyBlocked } from "@/lib/payMode";

export const runtime = "nodejs";

/**
 * 토스페이먼츠 결제창을 열기 전에 주문 번호·금액을 서버가 정해서 돌려줘요. (테스트 단계, 기본 꺼짐)
 * 금액은 서버의 가격표에서만 나오고, 화면에서 보낸 금액은 받지 않아요.
 */
export async function POST(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "toss-order", windowMs: 60_000, ip: 20, user: 10 }));
  if (denied) return denied;
  const headers = { "Cache-Control": "no-store" };

  const config = tossConfig();
  if (!config) return NextResponse.json({ error: "disabled" }, { status: 404, headers });
  // 정식 스위치가 켜졌는데 테스트 키거나 키가 없으면 주문을 만들지 않아요. (사유는 화면에 알리지 않아요)
  if (payKeyBlocked()) return NextResponse.json({ error: "disabled" }, { status: 404, headers });

  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "login" }, { status: 401, headers });

  const body = (await request.json().catch(() => null)) as { product?: unknown } | null;
  const product = parseTossProduct(body?.product);
  if (!product) return NextResponse.json({ error: "bad" }, { status: 400, headers });

  return NextResponse.json(
    {
      clientKey: config.clientKey,
      customerKey: customerKeyFor(session.sub, process.env.AUTH_SECRET ?? ""),
      orderId: newOrderId(product),
      orderName: PAY_NAMES[product],
      amount: PAY_PRICES[product],
    },
    { headers },
  );
}
