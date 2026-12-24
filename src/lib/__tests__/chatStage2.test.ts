import { describe, expect, it } from "vitest";
import { SUBJECT_GATE } from "@/lib/ai/chat";
import { unableReply } from "@/lib/ai/outOfScope";
import { closeFollowup, followupHello, pickFollowup } from "../chatFollowup";
import { parseRooms, roomCharacter, upsertRoom, type ChatRoom, type RoomMsg } from "../chatRooms";
import { parseCtx, targetOf, toChatCtx } from "../chatServer";
import { CONCERN_ROOMS, concernSummary } from "../concernRooms";
import type { ChatCtx } from "../chatContext";

const now = new Date("2026-12-24T03:00:00Z");
const DAY = 86_400_000;
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};
const ctxOf = (key: (typeof CONCERN_ROOMS)[number]["key"]): ChatCtx => ({ kind: "reading", concern: key, summary: concernSummary(key) });

describe("고민 방", () => {
  it("화면에 보인 상담가가 그대로 답하고, 고민마다 방이 하나예요", () => {
    for (const c of CONCERN_ROOMS) {
      expect(roomCharacter(ctxOf(c.key)).name).toBe(c.who);
      const a = upsertRoom([], ctxOf(c.key), now);
      expect(a.id).toBe(`concern:${c.key}`);
      expect(upsertRoom(a.rooms, ctxOf(c.key), new Date(now.getTime() + 3 * DAY)).rooms).toHaveLength(1);
      expect(parseRooms(JSON.parse(JSON.stringify(a.rooms)))[0].ctx.concern).toBe(c.key);
    }
  });
  it("무료 질문은 오늘의 한마디와 같은 하루 3번을 함께 써요", () => {
    const daily = targetOf("u", parseCtx({ kind: "daily" })!, now);
    expect(targetOf("u", parseCtx(ctxOf("love"))!, now)).toEqual(daily);
    expect(targetOf("u", parseCtx(ctxOf("money"))!, now)).toEqual(daily);
    expect(toChatCtx(parseCtx(ctxOf("money"))!).concern).toBe("money");
    expect(parseCtx({ kind: "reading", summary: "", concern: "x" })?.concern).toBeNull();
  });
  it("추천 질문은 되묻거나 거절하는 말에 걸리지 않아요", () => {
    for (const q of CONCERN_ROOMS.flatMap((c) => c.questions)) {
      expect(SUBJECT_GATE.test(q), q).toBe(false);
      expect(unableReply(q), q).toBeNull();
    }
  });
});

describe("지난 상담 안부", () => {
  const talk = (answer: Partial<RoomMsg> = {}): RoomMsg[] => [{ role: "user", text: "q", at: 1 }, { role: "dori", text: "a", at: 2, ...answer }];
  const room = (days: number, msgs = talk(), ctx: ChatCtx = ctxOf("money")): ChatRoom => ({ ...upsertRoom([], ctx, now).rooms[0], msgs, updatedAt: now.getTime() - days * DAY });
  it("2~7일 전 상담만 골라요", () => {
    expect(pickFollowup([room(1)], mem(), now)).toBeNull();
    expect(pickFollowup([room(8)], mem(), now)).toBeNull();
    expect(pickFollowup([room(7), room(3)], mem(), now)?.days).toBe(3);
  });
  it("답을 못 받았거나, 마음이 힘든 이야기거나, 오늘의 한마디·다른 사람 방이면 나오지 않아요", () => {
    expect(pickFollowup([room(3, [])], mem(), now)).toBeNull();
    expect(pickFollowup([room(3, talk({ error: true }))], mem(), now)).toBeNull();
    expect(pickFollowup([room(3, talk({ quiet: true }))], mem(), now)).toBeNull();
    expect(pickFollowup([room(3, talk({ text: "🤍 많이 힘들었겠다" }))], mem(), now)).toBeNull();
    expect(pickFollowup([room(3, talk(), { kind: "daily", summary: "" })], mem(), now)).toBeNull();
    expect(pickFollowup([room(3, talk(), { kind: "reading", summary: "주제: 재물운", other: true })], mem(), now)).toBeNull();
  });
  it("닫으면 그 상담으로는 다시 나오지 않고, 새로 상담하면 다시 나올 수 있어요", () => {
    const st = mem();
    closeFollowup(st, room(3));
    expect(pickFollowup([room(3)], st, now)).toBeNull();
    expect(pickFollowup([room(2)], st, now)).not.toBeNull();
  });
  it("먼저 안부를 물어요", () => {
    expect(followupHello(room(3)).text).toContain("돈 고민 이야기");
  });
});
