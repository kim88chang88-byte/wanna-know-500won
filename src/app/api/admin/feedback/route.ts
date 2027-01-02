import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin/auth";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { isCategory, isStatus } from "@/lib/feedback";
import { guardOrigin } from "@/lib/guard";

export const runtime = "nodejs";
export const maxDuration = 30;

const NO_STORE = { "Cache-Control": "no-store" };

function adminOnly(request: Request): NextResponse | null {
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  if (!session) return NextResponse.json({ error: "로그인이 필요해." }, { status: 401, headers: NO_STORE });
  if (!isAdmin(session.sub, process.env)) return NextResponse.json({ error: "관리자 권한이 없어." }, { status: 403, headers: NO_STORE });
  return null;
}

/** 제안·민원 목록(관리자만). ?category=payment 처럼 종류를 거를 수 있고, ?count=1 이면 새 글 개수만 돌려줘요. */
export async function GET(request: Request) {
  const denied = adminOnly(request);
  if (denied) return denied;
  const dbConfig = loadDbConfig(process.env);
  if (!dbConfig) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  const url = new URL(request.url);
  const db = createDb(dbConfig);
  try {
    const newCount = await db.countNewFeedback();
    if (url.searchParams.get("count") === "1") return NextResponse.json({ newCount }, { headers: NO_STORE });
    const cat = url.searchParams.get("category");
    const rows = await db.listFeedback(isCategory(cat) ? cat : null, 200);
    return NextResponse.json(
      {
        newCount,
        items: rows.map((r) => ({
          id: r.id,
          category: r.category,
          text: r.body,
          member: r.user_id ? `회원 ${r.user_id.slice(0, 6)}…` : "비회원",
          contact: r.contact,
          path: r.page_path,
          device: r.user_agent,
          status: r.status,
          at: r.created_at,
        })),
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error("admin feedback list failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "불러오지 못했어. (feedback 표가 아직 없으면 schema.sql 을 Run 해 주세요)" }, { status: 502, headers: NO_STORE });
  }
}

/** 상태 바꾸기(관리자만). 본문: { id: number, status: "new"|"seen"|"done" } */
export async function POST(request: Request) {
  const badOrigin = guardOrigin(request);
  if (badOrigin) return badOrigin;
  const denied = adminOnly(request);
  if (denied) return denied;
  let body: { id?: unknown; status?: unknown } | null;
  try {
    body = (await request.json()) as { id?: unknown; status?: unknown };
  } catch {
    return NextResponse.json({ error: "요청이 올바르지 않아." }, { status: 400, headers: NO_STORE });
  }
  if (typeof body?.id !== "number" || !Number.isInteger(body.id) || body.id < 1 || !isStatus(body.status)) {
    return NextResponse.json({ error: "요청이 올바르지 않아." }, { status: 400, headers: NO_STORE });
  }
  const dbConfig = loadDbConfig(process.env);
  if (!dbConfig) return NextResponse.json({ error: "DB 가 연결되어 있지 않아." }, { status: 503, headers: NO_STORE });
  try {
    await createDb(dbConfig).setFeedbackStatus(body.id, body.status);
  } catch (err) {
    console.error("admin feedback status failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "처리하지 못했어." }, { status: 502, headers: NO_STORE });
  }
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
