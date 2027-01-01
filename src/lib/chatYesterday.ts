import type { ChatRoom, RoomMsg } from "@/lib/chatRooms";
import { kstDay } from "@/lib/db/kst";

/*
 * 도란톡 첫 화면 "어제 그 얘기, 어떻게 됐어?" 카드.
 * 새로 저장하는 건 없어요. 이 기기에 이미 있는 대화방(마지막 대화 후 30일 보관, 언제든 삭제 가능) 중에서
 * 어제 마지막으로 이야기한 방의 주제만 보여 주고, 물어본 글은 보여 주지 않아요. 서버에 아무것도 보내지 않아요.
 */
const DISMISS_KEY = "wanna500:chat:yesterday:closed:v1";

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

/** "이번엔 숨길래": 이 대화로는 다시 보이지 않아요. 새로 이야기하면 그 대화로는 다시 나올 수 있어요. */
export function closeYesterday(st: Store | null, room: ChatRoom): void {
  try {
    st?.setItem(DISMISS_KEY, JSON.stringify([stamp(room), ...closedList(st).filter((x) => x !== stamp(room))].slice(0, 20)));
  } catch {
    /* 저장이 안 돼도 이번 방문에서는 닫혀요 */
  }
}

const isHeavy = (m: RoomMsg) => m.quiet === true || (m.role === "dori" && m.text.trimStart().startsWith("🤍"));
const answered = (r: ChatRoom) => r.msgs.some((m, i) => m.role === "user" && r.msgs[i + 1]?.role === "dori" && !r.msgs[i + 1].error);

/** 어제 마지막으로 이야기한 방 하나. 없거나 마음이 힘든 이야기였으면 null(카드를 숨겨요). */
export function pickYesterday(rooms: ChatRoom[], st: Store | null, now: Date = new Date()): ChatRoom | null {
  const closed = closedList(st);
  const today = Date.parse(kstDay(now));
  const list = rooms
    .filter((r) => r.ctx.kind !== "daily" && !r.ctx.other && r.updatedAt > 0 && answered(r) && !r.msgs.some(isHeavy) && !closed.includes(stamp(r)))
    .filter((r) => Math.round((today - Date.parse(kstDay(new Date(r.updatedAt)))) / 86_400_000) === 1)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return list[0] ?? null;
}

/** 카드를 누르면 도리가 먼저 건네는 말. 지난 대화 기록이 같은 방에 남아 있어서 맥락이 이어져요. */
export function yesterdayHello(room: ChatRoom, now: number = Date.now()): RoomMsg {
  return { role: "dori", at: now, text: `어제 얘기한 ${room.chip} 이야기, 그 뒤로 어떻게 됐어? 편하게 들려줘 ❄️` };
}
