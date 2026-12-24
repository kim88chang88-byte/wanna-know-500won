import { describe, expect, it } from "vitest";
import { buildPremiumReport } from "@/lib/premium/report";
import { summarizeReport, type ChatCtx } from "@/lib/chatContext";
import { reuseRoomCtx, upsertRoom } from "@/lib/chatRooms";
import type { SavedProfile } from "@/lib/profile";
import type { VaultSnapshot } from "@/lib/vault";
import { vaultChatCtx } from "../vaultChat";

const me: SavedProfile = { year: 1990, month: 5, day: 17, hour: 14, minute: 30, calendar: "solar", isLeapMonth: false, gender: "female" };
const mom: SavedProfile = { year: 1962, month: 3, day: 2, hour: null, minute: null, calendar: "solar", isLeapMonth: false, gender: "female" };
const now = new Date("2026-12-24T00:00:00Z");
const snap = (b: SavedProfile, partner: SavedProfile | null = null) => ({ v: 1, topic: "money", premium: false, report: buildPremiumReport(b, now, "basic", "재물운", false, null, partner) }) as unknown as VaultSnapshot;

describe("보관함 풀이를 상담실로 이어 가기", () => {
  it("네 기둥이 내 정보와 같으면 내 사주로 이어 가요", () => {
    const c = vaultChatCtx(snap(me), me, []);
    expect(c).toMatchObject({ kind: "reading", birth: me });
    expect(c?.other).toBeUndefined();
    expect(c?.summary).toContain("재물운");
  });
  it("기억해 둔 사람의 풀이면 그 사람 사주로 이어 가요", () => {
    expect(vaultChatCtx(snap(mom), me, [{ id: "1", label: "엄마", birth: mom }])).toMatchObject({ birth: mom, name: "엄마", other: true });
  });
  it("누구 풀이인지 모르거나 궁합이면 이어 가지 않아요", () => {
    expect(vaultChatCtx(snap(mom), me, [])).toBeNull();
    expect(vaultChatCtx(snap(me), null, [])).toBeNull();
    expect(vaultChatCtx(snap(me, mom), me, [])).toBeNull();
  });
  it("같은 사람·주제의 방이 있으면 그 방으로 가요", () => {
    const c = vaultChatCtx(snap(me), me, [])!;
    const first: ChatCtx = { kind: "reading", summary: summarizeReport(snap(me).report), birth: { gender: "female", year: 1990, month: 5, day: 17, hour: 14, minute: 30, calendar: "solar" }, name: "나" };
    const a = upsertRoom([], first, now);
    expect(upsertRoom(a.rooms, reuseRoomCtx(a.rooms, c), now).id).toBe(a.id);
    expect(reuseRoomCtx(a.rooms, { ...c, birth: mom })).toEqual({ ...c, birth: mom });
  });
});
