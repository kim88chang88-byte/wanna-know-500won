import type { ChatRoom, RoomMsg } from "@/lib/chatRooms";
import { kstDay } from "@/lib/db/kst";

/*
 * 홈의 "그 뒤로 어떻게 지냈어?" 안부 카드. 상담하고 2~7일이 지난 방 하나를 골라요.
 * 카드에는 주제만 보이고 물어본 글은 보이지 않아요. 이 기기에 있는 대화만 보고, 서버에 아무것도 보내지 않아요.
 */
const DISMISS_KEY = "wanna500:chat-followup:closed:v1";
const MIN_DAYS = 2;
const MAX_DAYS = 7;

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };

const stamp = (r: ChatRoom) => `${r.id}@${r.updatedAt}`;

function closedList(st: Store | null): string[] {
  try {
    const v = JSON.parse(st?.getItem(DISMISS_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** 이 상담으로는 다시 묻지 않아요. 새로 상담하면 그 상담으로는 다시 나올 수 있어요. */
export function closeFollowup(st: Store | null, room: ChatRoom): void {
  try {
    st?.setItem(DISMISS_KEY, JSON.stringify([stamp(room), ...closedList(st).filter((x) => x !== stamp(room))].slice(0, 20)));
  } catch {
    /* 저장이 안 돼도 이번 방문에서는 닫혀요 */
  }
}

/** 마음이 힘들다는 이야기를 나눈 방 (안내만 한 답, 마음을 달래는 🤍 답) */
const isHeavy = (m: RoomMsg) => m.quiet === true || (m.role === "dori" && m.text.trimStart().startsWith("🤍"));

const answered = (r: ChatRoom) => r.msgs.some((m, i) => m.role === "user" && r.msgs[i + 1]?.role === "dori" && !r.msgs[i + 1].error);

export function pickFollowup(rooms: ChatRoom[], st: Store | null, now: Date = new Date()): { room: ChatRoom; days: number } | null {
  const closed = closedList(st);
  const today = Date.parse(kstDay(now));
  const list = rooms
    // 오늘의 한마디 방은 지난 날이면 이어 쓸 수 없고, 다른 사람 사주로 본 방은 "너"의 안부가 아니에요
    .filter((r) => r.ctx.kind !== "daily" && !r.ctx.other && r.updatedAt > 0 && answered(r) && !r.msgs.some(isHeavy) && !closed.includes(stamp(r)))
    .map((room) => ({ room, days: Math.round((today - Date.parse(kstDay(new Date(room.updatedAt)))) / 86_400_000) }))
    .filter((x) => x.days >= MIN_DAYS && x.days <= MAX_DAYS)
    .sort((a, b) => b.room.updatedAt - a.room.updatedAt);
  return list[0] ?? null;
}

/** 안부 카드로 들어오면 상담가가 먼저 건네는 말과, 바로 고를 수 있는 대답 */
export function followupHello(room: ChatRoom, now: number = Date.now()): RoomMsg {
  return { role: "dori", at: now, text: `오랜만이야! 지난번에 얘기한 ${room.chip} 이야기, 그 뒤로 어떻게 지냈어? 편하게 들려줘 ❄️`, follow: ["잘 풀렸어!", "아직 그대로야", "생각이 바뀌었어"] };
}
