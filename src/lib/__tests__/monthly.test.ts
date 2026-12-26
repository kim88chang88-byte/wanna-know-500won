import { describe, expect, it } from "vitest";
import { monthChartOf, monthFortune, monthKeyOf, monthReport, openMonthKey } from "@/lib/daily/monthly";
import { pillarsOf } from "@/lib/premium/report";
import { calculateSaju } from "@/lib/saju/calculate";
import { parseVaultBody } from "@/lib/vault";

const birth = { year: 1995, month: 3, day: 14, hour: null, minute: null, calendar: "solar" as const, isLeapMonth: false, gender: "female" as const };
const chart = calculateSaju(birth);
const keys = Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`);

describe("이번 달 운세", () => {
  it("25일(한국 날짜)부터 다음 달을 열어요", () => {
    expect(openMonthKey(new Date("2026-12-24T14:59:00Z"))).toBe("2026-12");
    expect(openMonthKey(new Date("2026-12-24T15:00:00Z"))).toBe("2027-01");
    expect(openMonthKey(new Date("2027-01-02T00:00:00Z"))).toBe("2027-01");
  });

  it("운세 이름을 주고받아요", () => {
    expect(monthFortune("2027-01")).toBe("2027년 1월 운세");
    expect(monthKeyOf("2027년 1월 운세")).toBe("2027-01");
    expect(monthKeyOf("2027 신년운")).toBeNull();
    expect(monthKeyOf("재물운")).toBeNull();
    expect(monthKeyOf("2027년 13월 운세")).toBeNull();
  });

  it("같은 달은 늘 같고, 날짜와 점수가 범위 안이에요", () => {
    for (const key of keys) {
      const r = monthReport(chart, key);
      expect(monthReport(chart, key)).toEqual(r);
      expect(r.weeks).toHaveLength(4);
      expect(r.weeks[r.bestWeek]).toBe(Math.max(...r.weeks));
      expect(r.good).toHaveLength(3);
      expect(new Set(r.good.map((g) => g.act)).size).toBe(3);
      expect(r.good.map((g) => g.day)).not.toContain(r.care.day);
      for (const n of [r.score, ...r.weeks]) expect(n).toBeGreaterThanOrEqual(50);
    }
    expect(new Set(keys.map((k) => monthReport(chart, k).score)).size).toBeGreaterThan(3);
  });

  it("보관함에 저장한 네 기둥으로 같은 결과를 다시 만들어요", () => {
    const pillars = pillarsOf(birth);
    const saved = monthChartOf(pillars);
    expect(saved && monthReport(saved, "2027-01")).toEqual(monthReport(chart, "2027-01"));
    const parsed = parseVaultBody({ topic: "2027년 1월 운세", premium: false, report: { pillars, strength: {}, topic: {}, elements: [] }, note: null });
    expect(parsed?.title).toBe("2027년 1월 운세");
    expect(parsed?.snapshot.month).toBe("2027-01");
    expect(parsed?.summary).toBe(monthReport(chart, "2027-01").line);
  });
});
