import { NextResponse } from "next/server";
import { adminIds, isAdmin } from "@/lib/admin/auth";
import { buildMemberStats } from "@/lib/admin/memberStats";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { kstDay } from "@/lib/db/kst";
import { customerKeyFor } from "@/lib/tossPay";

export const runtime = "nodejs";
export const maxDuration = 30;
const NO_STORE = { "Cache-Control": "no-store" };

/** 관리자 전용: 회원 기준 지표(활성화·코호트·도란톡·구매). 숫자로 묶은 집계만 돌려줘요. (회원 번호·생년월일·대화 내용은 안 나가요) */
export async function GET(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!isAdmin(session.sub, process.env)) return NextResponse.json({ error: "관리자 권한이 없어." }, { status: 403, headers: NO_STORE });
  const cfg = loadDbConfig(process.env);
  if (!cfg) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  try {
    const db = createDb(cfg);
    const now = new Date();
    const since = new Date(now.getTime() - 92 * 86_400_000);
    const [sig, pays] = await Promise.all([db.listMemberSignals(kstDay(since)), db.listPayRefs().catch(() => [])]);
    const admins = new Set(adminIds(process.env));
    const secret = process.env.AUTH_SECRET ?? "";
    const users = sig.users.filter((u) => !admins.has(u.id));
    const ok = new Set(users.map((u) => u.id));
    const stats = buildMemberStats(
      {
        users,
        profileIds: sig.profileIds,
        draws: sig.draws.filter((r) => ok.has(r.user_id)),
        chat: sig.chat.filter((r) => ok.has(r.user_id)),
        stamps: sig.stamps.filter((r) => ok.has(r.user_id)),
        pays,
        refOf: (id) => customerKeyFor(id, secret),
      },
      now,
    );
    // 가입 후 90일 넘은 회원은 코호트 표에서 오래된 주가 너무 길어지지 않게 최근 13주만 보여요
    return NextResponse.json({ ...stats, cohorts: stats.cohorts.slice(0, 13) }, { headers: NO_STORE });
  } catch (err) {
    console.error("admin members failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "회원 기준 지표를 불러오지 못했어." }, { status: 502, headers: NO_STORE });
  }
}
