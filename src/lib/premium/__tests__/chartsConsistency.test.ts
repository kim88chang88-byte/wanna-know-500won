import { describe, expect, it } from "vitest";
import type { BirthInput } from "@/lib/saju/types";
import { buildPremiumReport } from "../report";
import { formatWon, niceScale } from "../book/charts";

const base: BirthInput = { year: 1990, month: 7, day: 13, hour: 8, minute: 30, calendar: "solar", isLeapMonth: false, gender: "female" };
const NOW = new Date("2027-01-03T10:00:00+09:00");
const money = (now = NOW) => buildPremiumReport(base, now, "full", "재물운", false).book.find((p) => p.key === "topic:money")!;

describe("1단계: 그래프·달력 수치 일치", () => {
  it("세로 눈금은 같은 간격이고 최댓값을 덮어요", () => {
    for (const m of [3_200, 9_000, 41_000, 63_000, 123_456]) {
      const { max, ticks } = niceScale(m);
      expect(max).toBeGreaterThanOrEqual(m);
      const d = ticks[1] - ticks[0];
      ticks.forEach((t, i) => expect(t).toBeCloseTo(i * d, 6));
      expect(ticks[ticks.length - 1]).toBe(max);
    }
  });
  it("재물 곡선은 20세에서 시작해 80세에서 끝나고, 구간 증가액은 곡선 점의 차이와 같아요", () => {
    const chart = money().chart!;
    expect(chart.mode).toBe("asset");
    const pts = chart.points;
    expect(pts[0].age).toBeGreaterThanOrEqual(20);
    expect(pts[pts.length - 1].endAge).toBeLessThanOrEqual(80);
    const peak = pts.findIndex((p) => p.peak === 1);
    const gain = (pts[peak].amount ?? 0) - (peak > 0 ? (pts[peak - 1].amount ?? 0) : 0);
    expect(chart.callouts[0].text).toContain(`약 ${formatWon(gain)} 늘어`);
    // 끝이 평평해지는 칸이 없어요(상한 밖 칸을 곡선에서 뺐어요)
    for (let i = 1; i < pts.length; i++) expect(pts[i].amount ?? 0).toBeGreaterThan(pts[i - 1].amount ?? 0);
  });
  it("'지금' 점은 오늘 값이 아니라 구간 끝까지의 값이라고 캡션과 본문 요약이 같은 말을 해요", () => {
    const chart = money().chart!;
    expect(chart.caption).toContain("오늘의 값이 아니라");
    const now = chart.callouts.find((c) => c.label === "지금 시기");
    if (now) expect(now.text).toContain("오늘의 자산이 아니야");
  });
  it("재물 달력은 오늘이 든 양력 달부터 시작해요(1월 3일 → 1월)", () => {
    const cal = money().tables.find((t) => t.title === "재물 달력")!;
    expect(cal.rows[0].label).toMatch(/ 1월$/);
    expect(cal.rows[0].current).toBe(true);
    const oct = money(new Date("2026-10-18T00:00:00+09:00")).tables.find((t) => t.title === "재물 달력")!;
    expect(oct.rows[0].label).toMatch(/ 10월$/);
  });
  it("본문이 꼽는 좋은 달 순서는 달력 점수 순위(높은 순, 같으면 앞 달)와 같아요", () => {
    const page = money();
    const cal = page.tables.find((t) => t.title === "재물 달력")!;
    const ranked = cal.rows.map((r, i) => ({ r, i })).filter((x) => typeof x.r.bar === "number").sort((a, b) => (b.r.bar ?? 0) - (a.r.bar ?? 0) || a.i - b.i);
    const body = page.sections.find((s) => s.heading === "재물 시기 한눈에")?.body ?? "";
    expect(body).toContain(`${ranked[0].r.label}(지수 ${ranked[0].r.bar})`);
    if (ranked[1]) expect(body).toContain(`그다음은 ${ranked[1].r.label}(지수 ${ranked[1].r.bar})`);
  });
  it("같은 입력으로 다시 만들어도 수치와 순위가 같아요", () => {
    const a = money();
    const b = money();
    expect(JSON.stringify(a.chart)).toBe(JSON.stringify(b.chart));
    expect(JSON.stringify(a.tables)).toBe(JSON.stringify(b.tables));
  });
});
