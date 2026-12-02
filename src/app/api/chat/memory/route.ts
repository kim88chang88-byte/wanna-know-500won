import { NextResponse } from "next/server";
import { takeAiBudget } from "@/lib/ai/budget";
import { extractMemory, mergeMemory, parseMemory } from "@/lib/ai/chatMemory";
import { isCrisis } from "@/lib/ai/chat";
import { hasAiKey } from "@/lib/ai/llm";
import { roomIdFor, roomLook } from "@/lib/chatRooms";
import type { ChatCtx } from "@/lib/chatContext";
import { canChat, dbOrNull, parseCtx, sessionOf } from "@/lib/chatServer";
import { enforceLimits, guardOrigin } from "@/lib/guard";

export const runtime = "nodejs";
export const maxDuration = 30;
const NO_STORE = { "Cache-Control": "no-store" };

/** 내가 기억시킨 메모 목록 (로그인한 본인만) */
export async function GET(request: Request) {
  const s = sessionOf(request);
  if (!s || !canChat(s.sub)) return NextResponse.json({ items: [] }, { headers: NO_STORE });
  const db = dbOrNull();
  if (!db) return NextResponse.json({ items: [] }, { headers: NO_STORE });
  try {
    return NextResponse.json({ items: parseMemory(await db.getChatMemory(s.sub)) }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ items: [] }, { headers: NO_STORE });
  }
}

/** 메모 지우기: {id} 하나, {room} 그 방에서 나온 것, {all:true} 전부 */
export async function DELETE(request: Request) {
  const denied = guardOrigin(request);
  if (denied) return denied;
  const s = sessionOf(request);
  if (!s) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  const db = dbOrNull();
  if (!db) return NextResponse.json({ error: "지금은 쓸 수 없어." }, { status: 503, headers: NO_STORE });
  let body: { id?: unknown; room?: unknown; all?: unknown } = {};
  try {
    body = ((await request.json()) as typeof body | null) ?? {};
  } catch {
    /* 본문 없음 */
  }
  try {
    const cur = parseMemory(await db.getChatMemory(s.sub));
    const next = body.all === true ? [] : cur.filter((m) => !(typeof body.id === "string" && m.id === body.id) && !(typeof body.room === "string" && body.room !== "" && m.room === body.room));
    await db.saveChatMemory(s.sub, next);
    return NextResponse.json({ items: next }, { headers: NO_STORE });
  } catch (err) {
    console.error("chat memory delete failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "지우지 못했어. 잠시 뒤에 다시 해 줘." }, { status: 502, headers: NO_STORE });
  }
}

/** 대화 뒤에 호출: 최근 대화에서 큰 일을 뽑아 메모에 더해요. 실패해도 대화에는 영향이 없어요. */
export async function POST(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "chat-memory", windowMs: 60_000, ip: 10, user: 10 }));
  if (denied) return denied;
  const s = sessionOf(request);
  if (!s || !canChat(s.sub)) return NextResponse.json({ ok: false }, { status: 403, headers: NO_STORE });
  const db = dbOrNull();
  if (!db || !hasAiKey()) return NextResponse.json({ ok: false }, { headers: NO_STORE });
  let body: { ctx?: unknown; messages?: unknown; about?: unknown } | null;
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400, headers: NO_STORE });
  }
  const ctx = parseCtx(body?.ctx);
  // 다른 사람 이야기(가족·친구 풀이)는 이용자 본인의 기억에 섞지 않아요
  if (!ctx || ctx.other || body?.about) return NextResponse.json({ ok: true, skipped: "other" }, { headers: NO_STORE });
  const raw = Array.isArray(body?.messages) ? (body!.messages as unknown[]) : [];
  const msgs: Array<{ role: "user" | "dori"; text: string }> = [];
  for (const m of raw.slice(-8)) {
    const { role, text } = (m ?? {}) as { role?: unknown; text?: unknown };
    if ((role === "user" || role === "dori") && typeof text === "string" && text.trim()) msgs.push({ role, text: text.trim().slice(0, 600) });
  }
  if (!msgs.some((m) => m.role === "user")) return NextResponse.json({ ok: true, skipped: "empty" }, { headers: NO_STORE });
  // 위기 대화는 기억에 넣지 않아요
  if (msgs.some((m) => m.role === "user" && isCrisis(m.text))) return NextResponse.json({ ok: true, skipped: "safe" }, { headers: NO_STORE });
  try {
    const cur = parseMemory(await db.getChatMemory(s.sub));
    if ((await takeAiBudget(process.env, db)) !== "ok") return NextResponse.json({ ok: true, skipped: "budget" }, { headers: NO_STORE });
    const fresh = await extractMemory(msgs, cur);
    if (fresh.length === 0) return NextResponse.json({ ok: true, added: 0 }, { headers: NO_STORE });
    const room: ChatCtx = { kind: ctx.kind, summary: ctx.summary, ...(ctx.birth ? { birth: ctx.birth } : {}), ...(ctx.partnerBirth ? { partnerBirth: ctx.partnerBirth } : {}), ...(ctx.partnerName ? { partnerName: ctx.partnerName } : {}), ...(ctx.name ? { name: ctx.name } : {}), ...(ctx.topic ? { topic: ctx.topic } : {}), ...(ctx.premium ? { premium: true } : {}) };
    const look = roomLook(room);
    const next = mergeMemory(cur, fresh, look.chip === "오늘" ? "오늘의 한마디" : look.chip === "궁합" ? "궁합" : look.title.slice(0, 20), roomIdFor(room));
    await db.ensureUser(s.sub, s.nick);
    await db.saveChatMemory(s.sub, next);
    return NextResponse.json({ ok: true, added: fresh.length }, { headers: NO_STORE });
  } catch (err) {
    console.error("chat memory failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ ok: false }, { headers: NO_STORE });
  }
}
