import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig, type Db } from "@/lib/db/supabase";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { vaultOwner } from "@/lib/vaultChat";
import { MAX_VAULT_BYTES, MAX_VAULT_ITEMS, parseVaultBody } from "@/lib/vault";

export const runtime = "nodejs";
const NO_STORE = { "Cache-Control": "no-store" };

function who(request: Request) {
  return verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
}

/** 보관함 첫 화면의 "최근에 본 풀이" 수 */
const RECENT = 3;

/** 최근 풀이 가운데 상담실로 이어 갈 수 있는 것. 못 알아내도 보관함은 그대로 보여 줘요. */
async function chatReady(db: Db, user: string): Promise<Set<string>> {
  try {
    const [rows, profile, people] = await Promise.all([db.recentVaultPillars(user, RECENT), db.getProfile(user), db.listPeople(user)]);
    return new Set(rows.filter((r) => (r.compat === null || r.compat === undefined) && vaultOwner(r.pillars, profile, people)).map((r) => r.id));
  } catch (err) {
    console.error("vault chatReady failed:", err instanceof Error ? err.message : "unknown");
    return new Set();
  }
}

/** 내 보관함 목록 (로그인한 본인만) */
export async function GET(request: Request) {
  const session = who(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  const config = loadDbConfig(process.env);
  if (!config) return NextResponse.json({ error: "보관함을 아직 쓸 수 없어." }, { status: 503, headers: NO_STORE });
  try {
    const db = createDb(config);
    const [items, chat] = await Promise.all([db.listVault(session.sub), chatReady(db, session.sub)]);
    return NextResponse.json({ items: items.map((it) => (chat.has(it.id) ? { ...it, chat: true } : it)) }, { headers: NO_STORE });
  } catch (err) {
    console.error("listVault failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "보관함을 불러오지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502, headers: NO_STORE });
  }
}

/** 방금 본 풀이를 내 보관함에 저장 (로그인한 본인만) */
export async function POST(request: Request) {
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "vault", windowMs: 60_000, ip: 20, user: 20 }));
  if (denied) return denied;
  const session = who(request);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  const config = loadDbConfig(process.env);
  if (!config) return NextResponse.json({ error: "보관함을 아직 쓸 수 없어." }, { status: 503, headers: NO_STORE });

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  if (raw.length > MAX_VAULT_BYTES + 5000) return NextResponse.json({ error: "저장할 내용이 너무 커." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  const parsed = parseVaultBody(body);
  if (!parsed) return NextResponse.json({ error: "저장할 수 없는 내용이야." }, { status: 400 });

  const db = createDb(config);
  try {
    if ((await db.countVault(session.sub)) >= MAX_VAULT_ITEMS) {
      return NextResponse.json({ error: `보관함이 가득 찼어. (최대 ${MAX_VAULT_ITEMS}개) 안 보는 것을 지우고 다시 저장해 줘.`, code: "full" }, { status: 409, headers: NO_STORE });
    }
    await db.ensureUser(session.sub, session.nick);
    const out = await db.insertVault(session.sub, {
      topic: parsed.snapshot.topic,
      premium: parsed.snapshot.premium,
      title: parsed.title,
      summary: parsed.summary,
      payload: parsed.snapshot,
      payloadHash: parsed.payloadHash,
    });
    return NextResponse.json({ ok: true, id: out.id, duplicate: out.duplicate }, { headers: NO_STORE });
  } catch (err) {
    console.error("insertVault failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "보관함에 저장하지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502, headers: NO_STORE });
  }
}
