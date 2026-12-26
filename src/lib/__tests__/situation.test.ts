import { describe, expect, it } from "vitest";
import { monthChatSummary, situationChatSummary } from "@/lib/daily/chatSummary";
import { roomCharacter } from "@/lib/chatRooms";
import { vaultChatCtx } from "@/lib/vaultChat";
import { SITUATION_KEYS, SITUATIONS, situationOf, situationResult } from "@/lib/daily/situation";
import { todayTopicOf } from "@/lib/daily/topicToday";
import { monthKeyOf } from "@/lib/daily/monthly";
import { isCompatFortune } from "@/lib/premium/compat";
import { pillarsOf } from "@/lib/premium/report";
import { calculateSaju } from "@/lib/saju/calculate";
import { parseVaultBody } from "@/lib/vault";

const birth = { year: 1995, month: 3, day: 14, hour: null, minute: null, calendar: "solar" as const, isLeapMonth: false, gender: "female" as const };
const chart = calculateSaju(birth);
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

describe("상황 골라 뽑기", () => {
  it("질문으로만 알아보고, 다른 운세 이름과 섞이지 않아요", () => {
    for (const k of SITUATION_KEYS) {
      const q = SITUATIONS[k].question;
      expect(situationOf(q)).toBe(k);
      expect(todayTopicOf(q)).toBeNull();
      expect(monthKeyOf(q)).toBeNull();
      expect(isCompatFortune(q)).toBe(false);
      expect(q.length).toBeLessThanOrEqual(40);
    }
    expect(situationOf("재물운")).toBeNull();
  });

  it("같은 날은 같고, 날마다 달라지며, 점수는 50~97 이에요", () => {
    for (const k of SITUATION_KEYS) {
      const all = days.map((d) => situationResult(chart, k, d));
      expect(situationResult(chart, k, days[0])).toEqual(all[0]);
      for (const r of all) {
        expect(r.score).toBeGreaterThanOrEqual(50);
        expect(r.score).toBeLessThanOrEqual(97);
        expect(r.nextDays).toHaveLength(2);
      }
      expect(new Set(all.map((r) => r.tier)).size).toBe(3);
    }
  });

  it("보관함에는 질문 제목과 뽑은 날이 남아요", () => {
    const parsed = parseVaultBody({ topic: SITUATIONS.confess.question, premium: false, report: { pillars: pillarsOf(birth), strength: {}, topic: {}, elements: [] }, note: null }, new Date("2026-12-26T16:00:00Z"));
    expect(parsed?.title).toBe(SITUATIONS.confess.question);
    expect(parsed?.snapshot.situation).toEqual({ key: "confess", day: "2026-12-27" });
    expect(parsed?.summary).toBe(situationResult(chart, "confess", "2026-12-27").verdict);
  });
});

describe("상담실 연결", () => {
  const room = (summary: string) => roomCharacter({ kind: "reading", summary }).name;

  it("상황마다 맞는 상담가에게 이어지고, 버튼 글의 이름도 같아요", () => {
    const want = { confess: "몽실이", interview: "룡이", spend: "보름이", exam: "룡이", makeup: "몽실이", change: "룡이" } as const;
    for (const k of SITUATION_KEYS) {
      expect(room(situationChatSummary(chart, k, "2026-12-27"))).toBe(want[k]);
      expect(SITUATIONS[k].chatLabel).toContain(want[k]);
    }
  });

  it("월 운세는 도리가 맡고, 보관함에서 이어도 같아요", () => {
    expect(room(monthChatSummary(chart, "2027-01"))).toBe("도리");
    const parsed = parseVaultBody({ topic: SITUATIONS.confess.question, premium: false, report: { pillars: pillarsOf(birth), strength: {}, topic: { label: "종합" }, elements: [] }, note: null });
    const ctx = parsed && vaultChatCtx(parsed.snapshot, birth, []);
    expect(ctx && roomCharacter(ctx).name).toBe("몽실이");
  });
});
