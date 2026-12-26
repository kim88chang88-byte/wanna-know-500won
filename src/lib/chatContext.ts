import { concernRoom, isConcernKey, type ConcernRoomKey } from "@/lib/concernRooms";
import type { BirthInput } from "@/lib/saju/types";

/*
 * "도리에게 더 물어보기" 대화방으로 넘기는 맥락. 들어온 곳(오늘 카드·500원 결과서·궁합 결과서)에 따라
 * 도리가 미리 아는 내용이 달라져요. 브라우저의 세션 저장소(탭을 닫으면 사라져요)에만 잠깐 두고 서버에 저장하지 않아요.
 */

export type ChatKind = "daily" | "reading" | "compat";

export interface ChatCtx {
  kind: ChatKind;
  /** 방금 본 풀이의 핵심 요약 (서버가 다시 한 번 길이를 줄여요) */
  summary: string;
  /** 결과서에서 들어올 때만: 풀이를 본 사람의 생년월일시. 오늘 카드는 저장된 내 정보를 서버가 읽어요. */
  birth?: BirthInput;
  /** 궁합에서만 */
  partnerBirth?: BirthInput;
  partnerName?: string;
  /** 부르는 이름 */
  name?: string | null;
  /** 다른 사람(가족·친구 등)의 풀이를 보고 들어왔어요: birth·name 은 그 사람 것이고, 상담도 그 사람 사주로 이어가요 */
  other?: boolean;
  /** 결과서의 주제 (신년운은 "study"): 상담실도 2027년 기준으로 맞춰요 */
  topic?: "study";
  /** 프리미엄 결과서에서 들어온 방 (각성한 도리 얼굴을 써요) */
  premium?: boolean;
  /** 상담실 첫 화면에서 고민을 골라 연 방: 저장된 내 사주로 답하고, 무료 질문은 오늘의 한마디와 함께 써요 */
  concern?: ConcernRoomKey;
}

export interface ChatMsg {
  role: "user" | "dori";
  text: string;
}

export const CHAT_CTX_KEY = "wanna500:chat:ctx:v1";
/** 상담실이 열리면 바로 보낼 질문 (추천 질문을 눌러 들어왔을 때만, 한 번 쓰고 지워요) */
export const CHAT_ASK_KEY = "wanna500:chat:ask:v1";
/** 홈의 안부 카드로 들어왔다는 표시: 상담가가 먼저 안부를 물어요 */
export const CHAT_HELLO_KEY = "wanna500:chat:hello:v1";
export const CHAT_LOG_KEY = "wanna500:chat:log:v1";
export const SUMMARY_MAX = 1500;
export const MSG_MAX = 400;
export const HISTORY_MAX = 8;
/** 한 대화에서 사용자가 보낼 수 있는 질문 수(처음 열 때 관리자 한정, 이후 무료·유료 횟수로 대체) */
export const TURN_CAP = 12;

export function saveChatCtx(ctx: ChatCtx, ask?: string, hello = false): void {
  try {
    sessionStorage.setItem(CHAT_CTX_KEY, JSON.stringify(ctx));
    sessionStorage.removeItem(CHAT_LOG_KEY);
    if (ask) sessionStorage.setItem(CHAT_ASK_KEY, ask.slice(0, MSG_MAX));
    else sessionStorage.removeItem(CHAT_ASK_KEY);
    if (hello) sessionStorage.setItem(CHAT_HELLO_KEY, "1");
    else sessionStorage.removeItem(CHAT_HELLO_KEY);
  } catch {
    /* 저장 실패는 무시: 대화방이 맥락 없이 열려요 */
  }
}

export function readChatCtx(): ChatCtx | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CHAT_CTX_KEY) ?? "null") as Partial<ChatCtx> | null;
    if (v && (v.kind === "daily" || v.kind === "reading" || v.kind === "compat") && typeof v.summary === "string") return v as ChatCtx;
  } catch {
    /* 깨진 값은 없는 것으로 */
  }
  return null;
}

/** 안부 표시를 꺼내면서 지워요 */
export function takeChatHello(): boolean {
  try {
    const on = sessionStorage.getItem(CHAT_HELLO_KEY) === "1";
    sessionStorage.removeItem(CHAT_HELLO_KEY);
    return on;
  } catch {
    return false;
  }
}

/** 바로 보낼 질문을 꺼내면서 지워요. 없으면 null */
export function takeChatAsk(): string | null {
  try {
    const q = sessionStorage.getItem(CHAT_ASK_KEY);
    sessionStorage.removeItem(CHAT_ASK_KEY);
    return q?.trim() ? q.trim().slice(0, MSG_MAX) : null;
  } catch {
    return null;
  }
}

/** 결과(PremiumReportView 와 같은 모양에서 필요한 것만)를 짧은 요약글로 줄여요. AI 에게는 데이터로만 가요. */
export function summarizeReport(r: {
  topic?: { label?: string; headline?: string; points?: { title: string; body: string }[] } | null;
  concern?: { text?: string } | null;
  compat?: { score: number; headline: string; relation?: string | null; summary?: string; ai?: { answer?: string } } | null;
}): string {
  const lines: string[] = [];
  if (r.concern?.text) lines.push(`고민: ${r.concern.text.slice(0, 200)}`);
  if (r.topic?.label) lines.push(`주제: ${r.topic.label}`);
  if (r.topic?.headline) lines.push(`한 줄 결론: ${r.topic.headline}`);
  for (const p of (r.topic?.points ?? []).slice(0, 3)) lines.push(`- ${p.title}: ${p.body.slice(0, 120)}`);
  if (r.compat) {
    lines.push(`궁합 점수: ${r.compat.score}점${r.compat.relation ? ` (${r.compat.relation})` : ""}`);
    lines.push(`궁합 한 줄: ${r.compat.headline}`);
    const t = r.compat.ai?.answer ?? r.compat.summary;
    if (t) lines.push(`궁합 요약: ${t.slice(0, 400)}`);
  }
  return lines.join("\n").slice(0, SUMMARY_MAX);
}

/** 밸런스게임에서 고른 고민 방과 첫 질문: 상담실 첫 화면이 열리면 그 방을 바로 열어 줘요. (한 번 쓰고 지워요) */
export const CHAT_PRESELECT_KEY = "wanna500:chat:preselect:v1";

export function savePreselect(key: ConcernRoomKey, ask: string): void {
  try {
    sessionStorage.setItem(CHAT_PRESELECT_KEY, JSON.stringify({ key, ask: ask.slice(0, MSG_MAX) }));
  } catch {
    /* 저장 실패는 무시: 상담실 첫 화면에서 직접 고르면 돼요 */
  }
}

/** 우리가 정해 둔 고민 방·질문일 때만 돌려줘요. 없거나 이상하면 null */
export function takePreselect(): { key: ConcernRoomKey; ask: string } | null {
  try {
    const raw = sessionStorage.getItem(CHAT_PRESELECT_KEY);
    sessionStorage.removeItem(CHAT_PRESELECT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { key?: unknown; ask?: unknown };
    if (!isConcernKey(v.key) || typeof v.ask !== "string") return null;
    return concernRoom(v.key).questions.includes(v.ask) ? { key: v.key, ask: v.ask } : null;
  } catch {
    return null;
  }
}
