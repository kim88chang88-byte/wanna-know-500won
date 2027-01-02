import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin/auth";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { sinceDayFor } from "@/lib/admin/stats";
import { summarizeReads } from "@/lib/premiumRead";

export const runtime = "nodejs";
const NO_STORE = { "Cache-Control": "no-store" };

/** 관리자 전용: 프리미엄 읽기 집계(건수만). 사람·생년월일·상담 내용은 없어요. */
export async function GET(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!isAdmin(session.sub, process.env)) return NextResponse.json({ error: "관리자 권한이 없어." }, { status: 403, headers: NO_STORE });
  const cfg = loadDbConfig(process.env);
  if (!cfg) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  const url = new URL(request.url);
  const days = Math.min(90, Math.max(1, Number(url.searchParams.get("days")) || 14));
  try {
    const rows = await createDb(cfg).listPremiumReads(sinceDayFor(days, new Date()));
    return NextResponse.json({ days, summary: summarizeReads(rows) }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "premium_read_stats 표가 아직 없거나 읽지 못했어." }, { status: 503, headers: NO_STORE });
  }
}
