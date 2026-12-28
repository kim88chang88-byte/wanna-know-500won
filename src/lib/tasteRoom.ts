import { saveChatCtx } from "@/lib/chatContext";
import { loadRooms, saveRooms, upsertRoom, withMsgs } from "@/lib/chatRooms";
import { tasteCtx, type Taste } from "@/lib/chatTaste";
import { getBrowserStorage } from "@/lib/drawCounter";

/** 맛보기에서 본 질문과 답을 상담실 방에 남기고, 상담실이 그 방을 열게 해요. */
export function openTasteRoom(t: Taste, now: Date = new Date()): void {
  const st = getBrowserStorage();
  const ctx = tasteCtx(t.topic, t.line);
  const { rooms, id } = upsertRoom(loadRooms(st), ctx, now);
  const old = rooms.find((r) => r.id === id)?.msgs ?? [];
  saveRooms(st, withMsgs(rooms, id, [...old, { role: "user", text: t.question, at: now.getTime() }, { role: "dori", text: t.answer, at: now.getTime() + 1 }], now));
  saveChatCtx(ctx);
}
