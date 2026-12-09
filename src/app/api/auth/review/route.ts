import { NextResponse } from "next/server";
import { clientKey, guardOrigin, takeLimitStrict } from "@/lib/guard";
import { createSessionToken, isSecretValid, SESSION_COOKIE } from "@/lib/auth/session";
import { REVIEW_NICK, reviewConfig, reviewCredentialsMatch, reviewUserId } from "@/lib/auth/reviewLogin";
import { createDb, loadDbConfig } from "@/lib/db/supabase";

export const runtime = "nodejs";

const WINDOW = 10 * 60 * 1000;
const REVIEW_SESSION_SEC = 60 * 60 * 24; // 심사 계정 로그인은 하루만 유지해요

/** 심사용 로그인(PG 심사 담당자용). 설정이 없으면 없는 주소처럼 404 를 돌려줘요. */
export async function POST(request: Request) {
  const cfg = reviewConfig();
  const secret = process.env.AUTH_SECRET;
  if (!cfg || !isSecretValid(secret)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const denied = guardOrigin(request);
  if (denied) return denied;

  const limits = await Promise.all([takeLimitStrict("review-login-ip", `ip:${clientKey(request)}`, 8, WINDOW), takeLimitStrict("review-login-all", "all", 40, WINDOW)]);
  const blocked = limits.find((l) => !l.ok);
  if (blocked && !blocked.ok) return NextResponse.json({ error: "시도가 너무 많아요. 잠시 뒤에 다시 해 주세요." }, { status: 429, headers: { "Retry-After": String(blocked.retryAfterSec) } });

  let body: { id?: unknown; password?: unknown } | null = null;
  try {
    body = (await request.json()) as { id?: unknown; password?: unknown };
  } catch {
    body = null;
  }
  if (!reviewCredentialsMatch(cfg, body?.id, body?.password, secret)) return NextResponse.json({ error: "아이디 또는 비밀번호가 맞지 않아요." }, { status: 401 });

  const sub = reviewUserId(secret);
  const dbConfig = loadDbConfig(process.env);
  if (dbConfig) {
    try {
      const db = createDb(dbConfig);
      await db.upsertUser(sub, undefined);
      if (!(await db.getNickname(sub))) await db.setNickname(sub, REVIEW_NICK);
    } catch (err) {
      console.error("review upsert failed:", err instanceof Error ? err.message : "unknown");
      return NextResponse.json({ error: "저장하지 못했어요." }, { status: 500 });
    }
  }
  const exp = Math.floor(Date.now() / 1000) + REVIEW_SESSION_SEC;
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, createSessionToken({ sub, nick: REVIEW_NICK, exp }, secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REVIEW_SESSION_SEC,
  });
  return res;
}
