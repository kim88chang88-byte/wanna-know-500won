import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { guardOrigin } from "@/lib/guard";
import { asSnapshot } from "@/lib/vault";
import { vaultChatCtx } from "@/lib/vaultChat";

export const runtime = "nodejs";
const NO_STORE = { "Cache-Control": "no-store" };

function ctx(request: Request) {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  const config = loadDbConfig(process.env);
  return { session, config };
}

/** 보관함에서 하나 꺼내 보기. 본인 것만 줘요. (다시 볼 때는 계산도 AI 도 부르지 않아요) */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, config } = ctx(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!config) return NextResponse.json({ error: "보관함을 아직 쓸 수 없어." }, { status: 503, headers: NO_STORE });
  const { id } = await params;
  try {
    const db = createDb(config);
    const row = await db.getVault(session.sub, id);
    const snapshot = row ? asSnapshot(row.payload) : null;
    if (!row || !snapshot) return NextResponse.json({ error: "찾을 수 없어." }, { status: 404, headers: NO_STORE });
    // 누구 풀이인지 알 수 있으면 상담실로 이어 갈 맥락도 함께 줘요 (못 알아내도 풀이는 그대로 보여 줘요)
    const chat = await Promise.all([db.getProfile(session.sub), db.listPeople(session.sub)])
      .then(([profile, people]) => vaultChatCtx(snapshot, profile, people))
      .catch(() => null);
    return NextResponse.json({ item: { id: row.id, title: row.title, created_at: row.created_at, snapshot, chat } }, { headers: NO_STORE });
  } catch (err) {
    console.error("getVault failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "불러오지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502, headers: NO_STORE });
  }
}

/** 보관함에서 지우기 (본인 것만) */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = guardOrigin(request);
  if (denied) return denied;
  const { session, config } = ctx(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!config) return NextResponse.json({ ok: true });
  const { id } = await params;
  try {
    await createDb(config).deleteVault(session.sub, id);
  } catch (err) {
    console.error("deleteVault failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "지우지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502, headers: NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
