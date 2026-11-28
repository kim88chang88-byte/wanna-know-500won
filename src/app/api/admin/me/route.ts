import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin/auth";
import { EXCLUDE_COOKIE } from "@/lib/admin/exclude";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

export const runtime = "nodejs";

/** 지금 로그인한 사람이 관리자인지만 알려 줘요. (관리자용 버튼을 보일지 정하는 데 써요. 고유번호는 돌려주지 않아요) */
export async function GET(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  const admin = !!session && isAdmin(session.sub, process.env);
  const res = NextResponse.json({ admin }, { headers: { "Cache-Control": "no-store" } });
  // 관리자가 쓴 브라우저는 로그아웃 상태로 봐도 통계에서 빼요(1년).
  if (admin) res.cookies.set(EXCLUDE_COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
