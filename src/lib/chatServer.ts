import { isAdmin } from "@/lib/admin/auth";
import { cleanNickname, cleanRelation } from "@/lib/personName";
import { isRelationLabel } from "@/lib/relationWords";
import { readCookie, SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session";
import type { ChatCtx, ChatKind } from "@/lib/chatContext";
import { isConcernKey, type ConcernRoomKey } from "@/lib/concernRooms";
import { freeFor, memQuota, roomKey, scopeFor } from "@/lib/chatQuota";
import { createDb, loadDbConfig } from "@/lib/db/supabase";
import { resolveBirth } from "@/lib/saju/birthPlace";
import type { BirthInput } from "@/lib/saju/types";

type Db = ReturnType<typeof createDb>;

export function sessionOf(request: Request) {
  return verifySessionToken(readCookie(request.headers.get("cookie"), SESSION_COOKIE), process.env.AUTH_SECRET);
}

/**
 * 상담방을 열어 줄 사람. 단계적으로 열 수 있어요.
 *  1) 기본: 관리자만
 *  2) CHAT_ALLOW_IDS="id1,id2": 관리자 + 적어 둔 회원(먼저 써 볼 사람들)
 *  3) CHAT_OPEN=true: 로그인한 모든 회원
 * 환경변수를 바꾼 뒤에는 재배포해야 적용돼요.
 */
export function canChatWith(sub: string | null | undefined, env: Record<string, string | undefined>): boolean {
  if (!sub) return false;
  if (env.CHAT_OPEN?.trim().toLowerCase() === "true") return true;
  if (isAdmin(sub, env)) return true;
  const allow = (env.CHAT_ALLOW_IDS ?? "").split(/[\s,]+/).filter(Boolean);
  return allow.includes(sub);
}

export function canChat(sub: string | null | undefined): boolean {
  return canChatWith(sub, process.env);
}

/** 서버 전체가 하루에 받는 상담 질문 수 상한(AI 비용 보호). CHAT_DAILY_CAP 로 바꾸고, 비우면 300. */
export function chatServerCap(env: Record<string, string | undefined>): number {
  const n = Number(env.CHAT_DAILY_CAP);
  return Number.isInteger(n) && n > 0 ? n : 300;
}

export function validBirth(v: unknown): BirthInput | null {
  if (typeof v !== "object" || v === null) return null;
  try {
    return resolveBirth(v as BirthInput).input;
  } catch {
    return null;
  }
}

export interface ParsedCtx {
  kind: ChatKind;
  summary: string;
  name: string | null;
  partnerName: string | null;
  birth: BirthInput | null;
  partnerBirth: BirthInput | null;
  topic: "study" | null;
  /** 다른 사람의 풀이에서 들어온 방 */
  other?: boolean;
  /** 프리미엄 결과서에서 들어온 방 (무료 질문을 일반 풀이 방과 따로 세요) */
  premium?: boolean;
  /** 상담실 첫 화면에서 고민을 골라 연 방 */
  concern?: ConcernRoomKey | null;
}

export function parseCtx(raw: unknown): ParsedCtx | null {
  const c = (raw ?? {}) as { kind?: unknown; summary?: unknown; birth?: unknown; partnerBirth?: unknown; partnerName?: unknown; name?: unknown; topic?: unknown; premium?: unknown; other?: unknown; concern?: unknown };
  const kind: ChatKind | null = c.kind === "daily" || c.kind === "reading" || c.kind === "compat" ? c.kind : null;
  if (!kind) return null;
  return {
    kind,
    summary: typeof c.summary === "string" ? c.summary : "",
    name: typeof c.name === "string" ? c.name.slice(0, 12) : null,
    partnerName: typeof c.partnerName === "string" ? c.partnerName.slice(0, 12) : null,
    birth: validBirth(c.birth),
    partnerBirth: kind === "compat" ? validBirth(c.partnerBirth) : null,
    topic: kind === "reading" && c.topic === "study" ? "study" : null,
    premium: kind === "reading" && c.premium === true,
    other: kind === "reading" && c.other === true,
    concern: kind === "reading" && isConcernKey(c.concern) ? c.concern : null,
  };
}

/** 사용자가 고른 "다른 사람"(이름과 생년월일시). 이상하면 null */
export function parseAbout(raw: unknown): { name: string; nickname: string | null; relation: string | null; birth: BirthInput } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const a = raw as { name?: unknown; relation?: unknown; birth?: unknown };
  const b = a.birth as { year?: unknown; month?: unknown; day?: unknown; gender?: unknown } | null;
  const birth = typeof b === "object" && b !== null && typeof b.year === "number" && typeof b.month === "number" && typeof b.day === "number" && (b.gender === "male" || b.gender === "female") ? validBirth(a.birth) : null;
  const name = typeof a.name === "string" ? a.name.replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 20) : "";
  if (!birth) return null;
  // 관계와 이름·별명을 따로 받아요. 예전 요청처럼 name 에 "엄마" 같은 관계 말이 들어오면 관계로 옮겨요(부르는 이름으로 쓰지 않아요).
  const given = cleanRelation(a.relation);
  const legacy = name && isRelationLabel(name) ? name : null;
  const relation = given ?? legacy;
  const nickname = name && !legacy ? cleanNickname(name) : null;
  return { name: nickname ?? relation ?? "그 사람", nickname, relation, birth };
}

export function dbOrNull(): Db | null {
  const cfg = loadDbConfig(process.env);
  return cfg ? createDb(cfg) : null;
}

export interface QuotaTarget {
  user: string;
  scope: string;
  free: number;
}

export function targetOf(user: string, ctx: ParsedCtx, now: Date = new Date()): QuotaTarget {
  // 고민 방은 오늘의 한마디와 하루 3번을 함께 써요
  if (ctx.concern) return { user, scope: scopeFor("daily", null, null, now), free: freeFor("daily") };
  return { user, scope: scopeFor(ctx.kind, ctx.birth, ctx.partnerBirth, now, roomKey(ctx.summary, ctx.topic ?? undefined, ctx.premium)), free: freeFor(ctx.kind) };
}

/** DB 가 없거나 함수를 아직 안 만들었으면 서버 메모리로 세요. (그래도 최소한의 제한은 돼요) */
export async function quotaLeft(db: Db | null, t: QuotaTarget): Promise<number> {
  if (db) {
    try {
      return await db.chatQuota(t.user, t.scope, t.free);
    } catch (e) {
      console.error("chatQuota failed:", e instanceof Error ? e.message : "unknown");
    }
  }
  return memQuota.get(t.user, t.scope, t.free);
}

/** 질문 1개 사용. 남은 수를 돌려주고, 남은 게 없으면 -1. */
export async function takeQuestion(db: Db | null, t: QuotaTarget): Promise<{ left: number; via: "db" | "mem" }> {
  if (db) {
    try {
      return { left: await db.chatTake(t.user, t.scope, t.free), via: "db" };
    } catch (e) {
      console.error("chatTake failed:", e instanceof Error ? e.message : "unknown");
    }
  }
  return { left: memQuota.take(t.user, t.scope, t.free), via: "mem" };
}

export async function refundQuestion(db: Db | null, t: QuotaTarget, via: "db" | "mem"): Promise<void> {
  try {
    if (via === "db" && db) await db.chatRefund(t.user, t.scope);
    else memQuota.refund(t.user, t.scope);
  } catch (e) {
    /* 돌려주지 못해도 답을 막지는 않아요. 다만 기록은 남겨요(횟수가 안 돌아온 일을 찾으려고) */
    console.error("chatRefund failed:", e instanceof Error ? e.message : "unknown");
  }
}

/** 서버가 정리한 ctx 를 방 번호·방 이름을 만드는 ChatCtx 모양으로 바꿔요. */
export function toChatCtx(c: ParsedCtx): ChatCtx {
  return {
    kind: c.kind,
    summary: c.summary,
    ...(c.birth ? { birth: c.birth } : {}),
    ...(c.partnerBirth ? { partnerBirth: c.partnerBirth } : {}),
    ...(c.partnerName ? { partnerName: c.partnerName } : {}),
    ...(c.name ? { name: c.name } : {}),
    ...(c.topic ? { topic: c.topic } : {}),
    ...(c.premium ? { premium: true } : {}),
    ...(c.concern ? { concern: c.concern } : {}),
  };
}
