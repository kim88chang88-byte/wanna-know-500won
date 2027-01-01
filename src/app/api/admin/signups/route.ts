import { NextResponse } from "next/server";
import { adminIds, isAdmin } from "@/lib/admin/auth";
import { buildSignupStats } from "@/lib/admin/signupStats";
import { sinceDayFor } from "@/lib/admin/stats";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";

export const runtime = "nodejs";
export const maxDuration = 30;
const NO_STORE = { "Cache-Control": "no-store" };

/** 관리자 전용: 최근 N일 신규 가입자 — 일별 수, 성별, 나이대. 숫자로 묶은 집계만 돌려줘요. (이름·회원 번호·생년월일은 안 나가요) */
export async function GET(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!isAdmin(session.sub, process.env)) return NextResponse.json({ error: "관리자 권한이 없어." }, { status: 403, headers: NO_STORE });
  const cfg = loadDbConfig(process.env);
  if (!cfg) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  const raw = Number(new URL(request.url).searchParams.get("days"));
  const days = [7, 30, 90].includes(raw) ? raw : 30;
  const now = new Date();
  try {
    const admins = new Set(adminIds(process.env));
    const rows = await createDb(cfg).listSignupProfiles(`${sinceDayFor(days, now)}T00:00:00+09:00`);
    const stats = buildSignupStats(rows.filter((r) => !admins.has(r.id)), days, now);
    return NextResponse.json(stats, { headers: NO_STORE });
  } catch (err) {
    console.error("admin signups failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "가입자 통계를 불러오지 못했어." }, { status: 502, headers: NO_STORE });
  }
}
