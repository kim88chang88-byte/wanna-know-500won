import { isAdmin } from "@/lib/admin/auth";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";

/** 관리자가 한 번이라도 로그인한 브라우저에 붙이는 표시. 이 표시가 있으면 방문·행동을 집계하지 않아요. */
export const EXCLUDE_COOKIE = "wanna500_ex";

/** 방문·행동 집계에서 뺄 요청인지: 지금 관리자로 로그인해 있거나, 예전에 관리자가 쓴 브라우저일 때. */
export function isExcludedFromStats(request: Request, env: Record<string, string | undefined> = process.env): boolean {
  const header = request.headers.get("cookie");
  if (readCookie(header, EXCLUDE_COOKIE) === "1") return true;
  const session = verifySessionToken(readCookie(header, SESSION_COOKIE), env.AUTH_SECRET);
  return !!session && isAdmin(session.sub, env);
}
