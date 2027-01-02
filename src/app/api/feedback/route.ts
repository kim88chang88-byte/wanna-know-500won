import { NextResponse } from "next/server";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { categoryLabel, cleanUserAgent, feedbackEnabled, parseFeedback } from "@/lib/feedback";
import { enforceLimits, guardOrigin } from "@/lib/guard";
import { notifyOps } from "@/lib/payAlert";


export const runtime = "nodejs";

/** 도리에게 한마디 접수. 로그인하지 않아도 남길 수 있고, 로그인했다면 계정과 연결해요. 같은 기기·주소에서 1분에 3건까지만 받아요. */
export async function POST(request: Request) {
  if (!feedbackEnabled()) return NextResponse.json({ error: "지금은 한마디를 받지 않아." }, { status: 404 });
  const denied = guardOrigin(request) ?? (await enforceLimits(request, { name: "feedback", windowMs: 60_000, ip: 3, user: 3, ipLoggedInFactor: 1 }, "너무 자주 보내고 있어. 잠시 뒤에 다시 남겨 줘."));
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "요청이 올바르지 않아. 다시 한 번 확인해 줘." }, { status: 400 });
  }
  const input = parseFeedback(body);
  if (!input) return NextResponse.json({ error: "종류를 고르고 내용을 두 글자 이상 적어 줘." }, { status: 400 });

  const dbConfig = loadDbConfig(process.env);
  if (!dbConfig) return NextResponse.json({ error: "지금은 받을 수 없어. 잠시 뒤에 다시 시도해 줘." }, { status: 503 });
  const session = verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
  const db = createDb(dbConfig);
  try {
    if (session) await db.ensureUser(session.sub, session.nick);
    await db.insertFeedback({
      userId: session?.sub ?? null,
      category: input.category,
      text: input.text,
      contact: input.contact,
      path: input.path,
      userAgent: cleanUserAgent(request.headers.get("user-agent")),
    });
  } catch (err) {
    console.error("insertFeedback failed:", err instanceof Error ? err.message : "unknown");
    return NextResponse.json({ error: "저장하지 못했어. 잠시 뒤에 다시 시도해 줘." }, { status: 502 });
  }
  // 운영자 알림(웹훅이 설정돼 있을 때만). 글 내용·연락처·회원 정보는 넣지 않아요. 실패해도 접수는 이미 끝났어요.
  await notifyOps(`[도리에게 한마디] 새 글 1건 (${categoryLabel(input.category)}) — 관리자 > 제안·민원에서 확인`);
  return NextResponse.json({ ok: true });
}
