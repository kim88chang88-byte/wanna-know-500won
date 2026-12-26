import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { isExcludedFromStats } from "@/lib/admin/exclude";
import { findSet, isSide } from "@/lib/balanceGame";
import { AB_GAMES } from "@/lib/balanceGames";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";

export const runtime = "nodejs";

/** 투표를 받을 수 있는 이름표(세트 w1 또는 A/B 게임 love·job)와 질문 수. 아니면 null */
function voteSet(id: unknown): { id: string; questions: number } | null {
  const set = findSet(id);
  if (set) return { id: set.id, questions: set.questions.length };
  return id === "love" || id === "job" ? { id: AB_GAMES[id].id, questions: 1 } : null;
}

/**
 * 밸런스게임 투표 집계. 질문 세트와 선택지는 정해진 것만 받고, 입력 글은 받지 않아요.
 * DB 가 없거나 테이블을 아직 안 만들었으면 counts 가 null 이고, 화면은 "비율 모으는 중"으로 보여 줘요.
 */
export async function GET(request: Request) {
  const set = voteSet(new URL(request.url).searchParams.get("set"));
  if (!set) return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  const config = loadDbConfig(process.env);
  let counts: Record<number, { a: number; b: number }> | null = null;
  if (config) {
    try {
      counts = await createDb(config).balanceCounts(set.id);
    } catch {
      counts = null;
    }
  }
  return NextResponse.json({ counts }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
}

export async function POST(request: Request) {
  const blocked = guardOrigin(request);
  if (blocked) return blocked;
  const denied = await enforceLimits(request, { name: "balance", windowMs: 60000, ip: 30, user: 30 });
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as { vid?: unknown; set?: unknown; q?: unknown; choice?: unknown } | null;
  const vid = typeof body?.vid === "string" ? body.vid : "";
  const set = voteSet(body?.set);
  const q = Number(body?.q);
  const choice = body?.choice;
  if (!/^[A-Za-z0-9-]{16,64}$/.test(vid) || !set || !Number.isInteger(q) || q < 1 || q > set.questions || !isSide(choice)) {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }

  const config = loadDbConfig(process.env);
  let counts: { a: number; b: number } | null = null;
  if (config) {
    const db = createDb(config);
    try {
      // 관리자의 투표는 집계에 섞이지 않게 기록하지 않아요.
      if (!isExcludedFromStats(request)) {
        const hashed = createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:balance:${vid}`).digest("hex").slice(0, 40);
        await db.balanceVote(set.id, q, hashed, choice);
      }
      counts = (await db.balanceCounts(set.id))[q] ?? null;
    } catch {
      counts = null;
    }
  }
  return NextResponse.json({ counts });
}
