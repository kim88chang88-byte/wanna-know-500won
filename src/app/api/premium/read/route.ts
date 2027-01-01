import { NextResponse } from "next/server";
import { isExcludedFromStats } from "@/lib/admin/exclude";
import { kstDay } from "@/lib/db/kst";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { cleanReadStat } from "@/lib/premiumRead";

export const runtime = "nodejs";

/**
 * 프리미엄 사주서 읽기 건수. { kind, chapter, bucket } 숫자만 받고, 누가 읽었는지는 받지도 저장하지도 않아요.
 * 실패해도 화면엔 영향이 없어요.
 */
export async function POST(request: Request) {
  const blocked = guardOrigin(request);
  if (blocked) return blocked;
  const denied = await enforceLimits(request, { name: "premium_read", windowMs: 60_000, ip: 90, user: 90 });
  if (denied) return denied;
  if (isExcludedFromStats(request)) return new NextResponse(null, { status: 204 });
  const stat = cleanReadStat(await request.json().catch(() => null));
  if (!stat) return NextResponse.json({ error: "요청이 올바르지 않아." }, { status: 400 });
  const config = loadDbConfig(process.env);
  if (!config) return new NextResponse(null, { status: 204 });
  try {
    await createDb(config).addPremiumRead(kstDay(new Date()), stat.kind, stat.chapter, stat.bucket);
  } catch {
    /* premium_read_stats 를 아직 안 만들었어도 괜찮아요 */
  }
  return new NextResponse(null, { status: 204 });
}
