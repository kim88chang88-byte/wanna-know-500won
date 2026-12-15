import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { payLive } from "@/lib/payMode";
import { tossConfig } from "@/lib/tossPay";

export const runtime = "nodejs";

/**
 * 도리 메뉴판의 결제 버튼을 토스 결제창으로 이을지 알려줘요.
 * 토스가 켜져 있고, 정식 결제 스위치(NEXT_PUBLIC_TOSS_PUBLIC)가 켜졌거나 심사용 계정(r_)이면 true 예요.
 * 그 전의 일반 회원은 지금처럼 체험 구매를 써요.
 */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  const eligible = !!tossConfig() && (payLive() || (!!session && session.sub.startsWith("r_")));
  return NextResponse.json({ eligible }, { headers });
}
