import { describe, expect, it } from "vitest";
import { buildPremiumReport } from "../report";
import { PREMIUM_TOC } from "../toc";

describe("프리미엄 목차", () => {
  it("실제 책의 쪽 수와 장 순서를 따라간다", () => {
    const r = buildPremiumReport({ year: 1990, month: 7, day: 13, hour: 8, minute: 30, calendar: "solar", isLeapMonth: false, gender: "female" }, new Date("2026-12-01T12:00:00+09:00"), "full", "프리미엄 사주 원국 리포트", false);
    expect(PREMIUM_TOC.length).toBe(r.book.length);
    r.book.forEach((p, i) => expect(PREMIUM_TOC[i].split(" · ")[0]).toBe(p.title.split(" · ")[0]));
  });
});
