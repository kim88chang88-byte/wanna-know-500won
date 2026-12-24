import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { kstDay } from "@/lib/db/kst";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { cleanStampDays } from "@/lib/stampSync";

export const runtime = "nodejs";

/*
 * 도장(결과를 받은 날짜)의 계정 저장. 회원이 직접 켠 경우에만 저장해요.
 * 저장된 날짜가 하나라도 있으면 켜진 상태이고, DELETE 로 모두 지우면 꺼져요.
 */

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function open(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "stamps", windowMs: 60_000, ip: 40, user: 30 }));
  if (denied) return { denied };
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return { denied: json({ error: "로그인이 필요해." }, 401) };
  const config = loadDbConfig(process.env);
  if (!config) return { denied: json({ error: "unavailable" }, 503) };
  return { session, db: createDb(config) };
}

/** 읽기도 POST: { days?, consent? }. 켜져 있거나 consent 가 true 일 때만 days 를 저장해요. */
export async function POST(request: Request) {
  const o = await open(request);
  if (o.denied) return o.denied;
  const body = (await request.json().catch(() => null)) as { days?: unknown; consent?: unknown } | null;
  const days = cleanStampDays(body?.days, kstDay(new Date()));
  try {
    const before = await o.db.listStampDays(o.session.sub);
    const fresh = days.filter((d) => !before.includes(d));
    if ((before.length === 0 && body?.consent !== true) || fresh.length === 0) return json({ saved: before.length > 0, days: before });
    await o.db.ensureUser(o.session.sub, o.session.nick);
    await o.db.addStampDays(o.session.sub, fresh);
    return json({ saved: true, days: [...before, ...fresh].sort() });
  } catch (err) {
    console.error("stamps failed:", err instanceof Error ? err.message : "unknown");
    return json({ error: "unavailable" }, 503);
  }
}

export async function DELETE(request: Request) {
  const o = await open(request);
  if (o.denied) return o.denied;
  try {
    await o.db.deleteStampDays(o.session.sub);
    return json({ saved: false, days: [] });
  } catch (err) {
    console.error("stamps delete failed:", err instanceof Error ? err.message : "unknown");
    return json({ error: "지우지 못했어. 잠시 뒤에 다시 시도해 줘." }, 502);
  }
}
