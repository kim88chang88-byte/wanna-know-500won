import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { isExcludedFromStats } from "@/lib/admin/exclude";
import { isValidAlloc } from "@/lib/balanceGames";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";

export const runtime = "nodejs";

const GAME = "alloc";

/**
 * 밸런스게임 "10만원 운 설계표" 집계. 숫자 4개(재물·연애·성공·건강, 각 1~4만원, 합계 10만원)만 받고 입력 글은 받지 않아요.
 * DB 가 없거나 테이블을 아직 안 만들었으면 null 이고, 화면은 "평균 모으는 중"으로 보여 줘요.
 */
export async function GET() {
  const config = loadDbConfig(process.env);
  let data: { n: number; avg: number[] } | null = null;
  if (config) {
    try {
      data = await createDb(config).balanceAllocAvg(GAME);
    } catch {
      data = null;
    }
  }
  return NextResponse.json({ data }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
}

export async function POST(request: Request) {
  const blocked = guardOrigin(request);
  if (blocked) return blocked;
  const denied = await enforceLimits(request, { name: "balance", windowMs: 60000, ip: 30, user: 30 });
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as { vid?: unknown; amounts?: unknown } | null;
  const vid = typeof body?.vid === "string" ? body.vid : "";
  const amounts = body?.amounts;
  if (!/^[A-Za-z0-9-]{16,64}$/.test(vid) || !isValidAlloc(amounts)) {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }

  const config = loadDbConfig(process.env);
  let data: { n: number; avg: number[] } | null = null;
  if (config) {
    const db = createDb(config);
    try {
      // 관리자의 투표는 집계에 섞이지 않게 기록하지 않아요.
      if (!isExcludedFromStats(request)) {
        const hashed = createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:balance:${vid}`).digest("hex").slice(0, 40);
        await db.balanceAllocVote(GAME, hashed, amounts);
      }
      data = await db.balanceAllocAvg(GAME);
    } catch {
      data = null;
    }
  }
  return NextResponse.json({ data });
}
