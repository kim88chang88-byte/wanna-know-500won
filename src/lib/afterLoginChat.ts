import type { ChatCtx } from "@/lib/chatContext";
import { TASTE_KEY } from "@/lib/chatTaste";
import { isDailyQuestion } from "@/lib/chatQuestions";
import { concernRoom, isConcernKey, type ConcernRoomKey } from "@/lib/concernRooms";

/**
 * 비회원이 "로그인하고 도리에게 더 물어보기"를 눌러 로그인 창으로 갔을 때, 로그인하고 돌아오면
 * 곧바로 도유 상담실로 보내려고 "어떤 한마디를 보고 있었는지"만 잠깐 이 기기에 적어 둬요.
 * (이름·생일은 넣지 않아요.) 20분이 지나거나 로그인 창을 그냥 닫으면 지워요.
 */
export const AFTER_LOGIN_CHAT_KEY = "wanna500:after-login-chat:v1";
export const AFTER_LOGIN_CHAT_TTL_MS = 20 * 60 * 1000;
/** 하단 메뉴의 "도유상담실"을 비로그인으로 눌러 로그인 창으로 갔다는 표시예요. (로그인하고 돌아오면 상담실로 보내요) */
export const AFTER_LOGIN_GO_CHAT_KEY = "wanna500:after-login-go-chat:v1";

/** 밸런스게임에서 "도리에게 물어보기"를 눌러 로그인하러 갔다는 표시: 로그인하고 돌아오면 그 고민 방으로 가요. */
export const AFTER_LOGIN_CONCERN_KEY = "wanna500:after-login-concern:v1";

type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void };

export function saveAfterLoginChat(store: Store | null, ctx: ChatCtx, ask?: string, now: number = Date.now()): void {
  try {
    store?.setItem(AFTER_LOGIN_CHAT_KEY, JSON.stringify({ kind: ctx.kind, summary: ctx.summary.slice(0, 600), ...(ask ? { ask } : {}), at: now }));
  } catch {
    /* 저장이 안 돼도 로그인 뒤에 직접 다시 누르면 돼요 */
  }
}

function removeKey(store: Store | null, key: string): void {
  try {
    if (!store) return;
    if (store.removeItem) store.removeItem(key);
    else store.setItem(key, "");
  } catch {
    /* 무시 */
  }
}

/** 로그인 창을 닫거나 다른 이유로 로그인하러 갈 때, 이어서 갈 상담실 표시를 모두 지워요. */
export function clearAfterLoginChat(store: Store | null): void {
  removeKey(store, AFTER_LOGIN_CHAT_KEY);
  removeKey(store, AFTER_LOGIN_GO_CHAT_KEY);
  removeKey(store, AFTER_LOGIN_CONCERN_KEY);
  removeKey(store, TASTE_KEY);
}

export function saveAfterLoginConcern(store: Store | null, key: ConcernRoomKey, ask: string, now: number = Date.now()): void {
  try {
    store?.setItem(AFTER_LOGIN_CONCERN_KEY, JSON.stringify({ key, ask, at: now }));
  } catch {
    /* 저장이 안 돼도 로그인 뒤에 직접 다시 누르면 돼요 */
  }
}

function parseConcern(raw: string | null | undefined, now: number): { key: ConcernRoomKey; ask: string } | null {
  try {
    if (!raw) return null;
    const v = JSON.parse(raw) as { key?: unknown; ask?: unknown; at?: unknown };
    if (!isConcernKey(v.key) || typeof v.ask !== "string" || typeof v.at !== "number") return null;
    if (now < v.at || now - v.at > AFTER_LOGIN_CHAT_TTL_MS) return null;
    return concernRoom(v.key).questions.includes(v.ask) ? { key: v.key, ask: v.ask } : null;
  } catch {
    return null;
  }
}

/** 지우지 않고 보기만 해요. 있고 20분 안이고 우리가 정해 둔 고민 방·질문일 때만 돌려줘요. */
export function peekAfterLoginConcern(store: Store | null, now: number = Date.now()): { key: ConcernRoomKey; ask: string } | null {
  try {
    return parseConcern(store?.getItem(AFTER_LOGIN_CONCERN_KEY), now);
  } catch {
    return null;
  }
}

/** 꺼내면서 지워요. */
export function takeAfterLoginConcern(store: Store | null, now: number = Date.now()): { key: ConcernRoomKey; ask: string } | null {
  const found = peekAfterLoginConcern(store, now);
  removeKey(store, AFTER_LOGIN_CONCERN_KEY);
  return found;
}

/*
 * 앱 안 브라우저에서 기본 브라우저로 옮기면 이 기기 저장소가 이어지지 않아서,
 * 넘기는 주소에 "어느 고민의 몇 번째 질문인지"만 붙여요. (질문 글이나 개인정보는 넣지 않아요)
 */
export const CONCERN_PARAM = "ask";

export function withConcernParam(url: string, concern: { key: ConcernRoomKey; ask: string } | null): string {
  if (!concern) return url;
  const i = concernRoom(concern.key).questions.indexOf(concern.ask);
  if (i < 0) return url;
  try {
    const u = new URL(url);
    u.searchParams.set(CONCERN_PARAM, `${concern.key}-${i}`);
    return u.toString();
  } catch {
    return url;
  }
}

export function concernFromSearch(search: string): { key: ConcernRoomKey; ask: string } | null {
  const m = /^([a-z]+)-(\d)$/.exec(new URLSearchParams(search).get(CONCERN_PARAM) ?? "");
  if (!m || !isConcernKey(m[1])) return null;
  const ask = concernRoom(m[1]).questions[Number(m[2])];
  return ask ? { key: m[1], ask } : null;
}

/** 하단 메뉴 "도유상담실"로 로그인하러 갈 때: 로그인하고 돌아오면 상담실로 가도록 표시해 둬요. */
export function saveAfterLoginGoChat(store: Store | null, now: number = Date.now()): void {
  try {
    store?.setItem(AFTER_LOGIN_GO_CHAT_KEY, JSON.stringify({ at: now }));
  } catch {
    /* 저장이 안 돼도 로그인 뒤에 직접 다시 누르면 돼요 */
  }
}

/** 표시를 꺼내면서 지워요. 있고 20분 안이면 true. */
export function takeAfterLoginGoChat(store: Store | null, now: number = Date.now()): boolean {
  try {
    const raw = store?.getItem(AFTER_LOGIN_GO_CHAT_KEY);
    removeKey(store, AFTER_LOGIN_GO_CHAT_KEY);
    if (!raw) return false;
    const v = JSON.parse(raw) as { at?: unknown };
    return typeof v.at === "number" && now >= v.at && now - v.at <= AFTER_LOGIN_CHAT_TTL_MS;
  } catch {
    return false;
  }
}

/** 적어 둔 것을 꺼내면서 지워요. 없거나 20분이 지났거나 깨졌으면 null. ask 는 우리가 놓은 추천 질문일 때만 돌려줘요. */
export function takeAfterLoginChat(store: Store | null, now: number = Date.now()): { ctx: ChatCtx; ask?: string } | null {
  try {
    const raw = store?.getItem(AFTER_LOGIN_CHAT_KEY);
    removeKey(store, AFTER_LOGIN_CHAT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { kind?: unknown; summary?: unknown; ask?: unknown; at?: unknown };
    if (v.kind !== "daily" || typeof v.summary !== "string" || !v.summary || typeof v.at !== "number") return null;
    if (now - v.at > AFTER_LOGIN_CHAT_TTL_MS || now < v.at) return null;
    return { ctx: { kind: "daily", summary: v.summary }, ...(isDailyQuestion(v.ask) ? { ask: v.ask } : {}) };
  } catch {
    return null;
  }
}
