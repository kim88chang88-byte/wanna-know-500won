import { describe, expect, it } from "vitest";
import type { BirthInput } from "@/lib/saju/types";
import { buildPremiumReport } from "../report";
import { previewBlank } from "../book/lock";
import { flattenFineChart, formatWon, SCORE_NOTE } from "../book/charts";
import type { BookChart } from "../types";

const NOW = new Date("2026-10-18T00:00:00+09:00");
const base: BirthInput = { year: 1990, month: 7, day: 13, hour: 8, minute: 30, calendar: "solar", isLeapMonth: false, gender: "female" };
const KEYS = ["topic:money", "topic:love", "topic:career"];

describe("나이별 기운 흐름 그래프", () => {
  for (const gender of ["female", "male"] as const) {
    it(`${gender}: 재물·연애·직업 장에 그래프가 있고 값이 정상이다`, () => {
      const r = buildPremiumReport({ ...base, gender }, NOW, "full", "연애운", false);
      for (const k of KEYS) {
        const chart = r.book.find((p) => p.key === k)?.chart;
        expect(chart, k).toBeDefined();
        const pts = chart!.points;
        expect(pts.length).toBeGreaterThanOrEqual(6);
        for (const p of pts) {
          expect(p.value).toBeGreaterThanOrEqual(8);
          expect(p.value).toBeLessThanOrEqual(95);
          expect(p.endAge).toBeGreaterThan(p.age);
        }
        expect(pts.filter((p) => p.current).length).toBeLessThanOrEqual(1);
        expect(pts.filter((p) => p.peak === 1).length).toBe(1);
        // 재물(자산) 그래프는 금액이 늘지 않는 칸(20세 전)을 빼고 고르므로, 늘어난 칸 중 가장 높은 값이에요
        const pool = chart!.mode === "asset" ? pts.filter((p, i) => (p.amount ?? 0) - (i > 0 ? (pts[i - 1].amount ?? 0) : 0) > 0) : pts;
        expect(pts.find((p) => p.peak === 1)!.value).toBe(Math.max(...pool.map((p) => p.value)));
        expect(chart!.callouts[0].text).toMatch(/세/);
      }
    });
  }

  it("재물 그래프는 가상 누적 자산(만원)으로 그려지고 20세 이후 줄지 않는다", () => {
    const r = buildPremiumReport(base, NOW, "full", "재물운", false);
    const chart = r.book.find((p) => p.key === "topic:money")!.chart!;
    expect(chart.mode).toBe("asset");
    const amts = chart.points.map((p) => p.amount ?? 0);
    for (let i = 1; i < amts.length; i++) expect(amts[i]).toBeGreaterThanOrEqual(amts[i - 1]);
    expect(Math.max(...amts)).toBeGreaterThanOrEqual(30_000);
    expect(Math.max(...amts)).toBeLessThanOrEqual(250_000);
    expect(chart.caption).toMatch(/실제 수입·재산/);
    expect(chart.callouts.some((c) => /억|만원/.test(c.text))).toBe(true);
  });

  it("연애·직업 그래프는 금액이 아니라 지수다", () => {
    const r = buildPremiumReport(base, NOW, "full", "연애운", false);
    expect(r.book.find((p) => p.key === "topic:love")!.chart!.mode).toBe("index");
    expect(r.book.find((p) => p.key === "topic:career")!.chart!.points.every((p) => p.amount === undefined)).toBe(true);
  });

  it("그래프가 없는 장도 있다(서문 등)", () => {
    const r = buildPremiumReport(base, NOW, "full", "연애운", false);
    expect(r.book.find((p) => p.key === "preface")?.chart).toBeUndefined();
  });

  it("같은 입력이면 같은 그래프이고, 남녀에 따라 연애 그래프가 다를 수 있다", () => {
    const a = buildPremiumReport(base, NOW, "full", "연애운", false);
    const b = buildPremiumReport(base, NOW, "full", "연애운", false);
    expect(JSON.stringify(a.book.find((p) => p.key === "topic:love")?.chart)).toBe(JSON.stringify(b.book.find((p) => p.key === "topic:love")?.chart));
  });

  it("잠그면 현재 대운 이후 칸이 가려지고 풀이 문구가 빠진다", () => {
    const r = buildPremiumReport(base, NOW, "full", "연애운", true);
    const chart = r.book.find((p) => p.key === "topic:money")!.chart!;
    const ci = chart.points.findIndex((p) => p.current);
    expect(ci).toBeGreaterThanOrEqual(0);
    chart.points.forEach((p, i) => expect(Boolean(p.locked)).toBe(i > ci));
    expect(chart.callouts.every((c) => c.label === "지금 시기")).toBe(true);
    expect(JSON.stringify(chart.points.filter((p) => p.locked).map((p) => p.value))).toBe(JSON.stringify(chart.points.filter((p) => p.locked).map(() => 0)));
  });

  it("미리 보기에서 가려진 쪽은 그래프도 내려가지 않는다", () => {
    const r = buildPremiumReport(base, NOW, "full", "연애운", false);
    const blank = previewBlank(r.book, 5);
    for (const p of blank.filter((x) => x.no >= 5)) expect(p.chart).toBeUndefined();
  });
});

describe("formatWon", () => {
  it("만원·억 단위를 읽기 쉽게 바꾼다", () => {
    expect(formatWon(5000)).toBe("5,000만원");
    expect(formatWon(32000)).toBe("3.2억");
    expect(formatWon(120000)).toBe("12억");
    expect(formatWon(30000)).toBe("3억");
  });

  it("옛 1년 간격 연애운 그래프는 10년 단위 점으로 다시 묶인다", () => {
    const fine = Array.from({ length: 31 }, (_, i) => ({ age: 10 + i, endAge: 10 + i, ganzhi: "갑자", value: 40 + (i % 7), fine: true as const, ...(10 + i === 35 ? { current: true as const } : {}) }));
    const old: BookChart = {
      tone: "love", title: "나이별 인연 기운 흐름", caption: "옛 설명", mode: "index",
      points: [{ age: 1, endAge: 9, ganzhi: "갑자", value: 45 }, ...fine, { age: 41, endAge: 60, ganzhi: "갑자", value: 50 }, { age: 61, endAge: 80, ganzhi: "갑자", value: 60 }],
      callouts: [{ label: "지금 시기", text: "35세" }, { label: "평생으로 보면 가장 짙은 시기", text: "61~80세" }],
    };
    const flat = flattenFineChart(old);
    expect(flat.points.some((p) => p.fine)).toBe(false);
    expect(flat.points.length).toBe(6);
    expect(flat.points.every((p) => p.endAge > p.age)).toBe(true);
    expect(flat.points.filter((p) => p.current).length).toBe(1);
    expect(flat.points.filter((p) => p.peak === 1).length).toBe(1);
    expect(flat.caption).not.toBe("옛 설명");
  });
});

describe("재물 그래프: 순위·증가액·곡선이 모순 없다", () => {
  const births = [1960, 1971, 1983, 1990, 1996, 2001, 2008];
  for (const year of births) {
    for (const gender of ["female", "male"] as const) {
      it(`${year}년생 ${gender}: 좋은 시기의 증가액이 0원이 아니고 곡선과 같은 숫자다`, () => {
        const r = buildPremiumReport({ ...base, year, gender }, NOW, "full", "재물운", false);
        const chart = r.book.find((p) => p.key === "topic:money")!.chart!;
        if (chart.mode !== "asset") return;
        const pts = chart.points;
        const gain = (i: number) => (pts[i].amount ?? 0) - (i > 0 ? (pts[i - 1].amount ?? 0) : 0);
        for (const peak of [1, 2] as const) {
          const i = pts.findIndex((p) => p.peak === peak);
          if (i < 0) continue;
          expect(gain(i), `peak${peak}`).toBeGreaterThan(0);
          const call = chart.callouts.find((c) => c.text.includes(`${pts[i].age}~${pts[i].endAge}세`))!;
          expect(call.text).toContain(`약 ${formatWon(gain(i))} 늘어`);
        }
        // 설명에 점수 만점 기준이 한 줄 들어 있다
        expect(chart.caption).toContain(SCORE_NOTE.trim());
      });
    }
  }

  it("지수 그래프에도 점수 만점 기준이 있다", () => {
    const r = buildPremiumReport(base, NOW, "full", "연애운", false);
    expect(r.book.find((p) => p.key === "topic:love")!.chart!.caption).toMatch(/100점이 만점/);
  });
});

