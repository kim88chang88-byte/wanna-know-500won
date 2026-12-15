import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { tossConfig } from "@/lib/tossPay";

export const runtime = "nodejs";

/**
 * 도리 메뉴판의 결제 버튼을 토스 결제창으로 이을지 알려줘요.
 * 토스가 켜져 있고(테스트 키 단계) 심사용 계정(r_)으로 로그인한 경우에만 true 예요.
 * 일반 회원은 정식 결제가 열리기 전까지 지금처럼 체험 구매를 써요.
 */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  const eligible = !!tossConfig() && !!session && session.sub.startsWith("r_");
  return NextResponse.json({ eligible }, { headers });
}
