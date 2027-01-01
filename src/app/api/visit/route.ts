import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { isExcludedFromStats } from "@/lib/admin/exclude";
import { kstDay } from "@/lib/db/kst";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { isSrcLabel, refererHost, SRC_COOKIE, sourceLabel } from "@/lib/visitTrack";

export const runtime = "nodejs";

/**
 * 랜딩의 방문자 수(Today / Total). 브라우저가 만든 무작위 ID 를 서버에서 해시해서 세요.
 * 이름·IP 는 저장하지 않아요. DB 가 없거나 함수를 아직 안 만들었으면 503 을 돌려주고, 화면은 숫자를 숨겨요.
 */
export async function POST(request: Request) {
  const blocked = guardOrigin(request);
  if (blocked) return blocked;
  const denied = await enforceLimits(request, { name: "visit", windowMs: 60000, ip: 20, user: 20 });
  if (denied) return denied;

  // 관리자 방문은 세지 않아요(숫자는 이 브라우저에서만 숨겨져요).
  if (isExcludedFromStats(request)) return new NextResponse(null, { status: 204 });

  const body = (await request.json().catch(() => null)) as { vid?: unknown; utm?: unknown; friend?: unknown; ref?: unknown } | null;
  const vid = typeof body?.vid === "string" ? body.vid : "";
  if (!/^[A-Za-z0-9-]{16,64}$/.test(vid)) return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });

  const config = loadDbConfig(process.env);
  if (!config) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  const hashed = createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:visit:${vid}`).digest("hex").slice(0, 40);
  try {
    const counts = await createDb(config).recordVisit(kstDay(new Date()), hashed);
    if (!counts) return NextResponse.json({ error: "unavailable" }, { status: 503 });
    // 처음 온 경로(출처). 도메인만 남기고 주소·검색어는 버려요. 실패해도 방문자 수에는 영향 없어요.
    let srcCookie = "";
    try {
      const host = refererHost(typeof body?.ref === "string" ? body.ref : "", request.headers.get("host"));
      const db = createDb(config);
      await db.setVisitSource(hashed, sourceLabel({ friend: body?.friend === true, utm: body?.utm, host }));
      // 결제 때 "어느 경로에서 왔나"를 주문에 적으려고, 처음 온 경로 이름표(기록된 값)를 이 브라우저에도 둬요.
      const stored = await db.getVisitSource(hashed);
      if (isSrcLabel(stored)) srcCookie = stored;
    } catch {
      // visit_attr 함수를 아직 안 만들었어도 괜찮아요
    }
    const res = NextResponse.json(counts, { headers: { "Cache-Control": "no-store" } });
    if (srcCookie) res.cookies.set(SRC_COOKIE, srcCookie, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
    return res;
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
