import { describe, expect, it } from "vitest";
import { cleanStampDays, ownsLocalStamps, stampLine, STAMP_OWNER_KEY, visibleStampDays } from "../stampSync";

const store = (owner: string | null) => ({ getItem: (k: string) => (k === STAMP_OWNER_KEY ? owner : null), setItem: () => {}, removeItem: () => {} });

describe("도장 계정 저장", () => {
  it("없는 날짜·미래·너무 오래된 날·중복은 버려요", () => {
    expect(cleanStampDays(["2026-12-24", "2026-12-24", "2026-12-25", "2026-02-30", "2024-01-01", "x", 3], "2026-12-24")).toEqual(["2026-12-24"]);
    expect(cleanStampDays("2026-12-24", "2026-12-24")).toEqual([]);
  });
  it("다른 계정이 저장해 간 기기 기록은 내 것으로 보지 않아요", () => {
    expect(ownsLocalStamps(store(null), "a")).toBe(true);
    expect(ownsLocalStamps(store("a"), "a")).toBe(true);
    expect(ownsLocalStamps(store("b"), "a")).toBe(false);
  });
  it("저장을 켰으면 서버와 내 기기 기록을 합쳐요", () => {
    expect(visibleStampDays(false, ["2026-12-01"], ["2026-12-02"], true)).toEqual(["2026-12-02"]);
    expect(visibleStampDays(true, ["2026-12-01"], ["2026-12-02"], true)).toEqual(["2026-12-01", "2026-12-02"]);
    expect(visibleStampDays(true, ["2026-12-01"], ["2026-12-02"], false)).toEqual(["2026-12-01"]);
  });
  it("홈 한 줄", () => {
    expect(stampLine([], "2026-12-24")).toBe("오늘 뽑으면 도장 1일째");
    expect(stampLine(["2026-12-22", "2026-12-23"], "2026-12-24")).toBe("도장 2일째 · 오늘 뽑으면 3일째");
    expect(stampLine(["2026-12-23", "2026-12-24"], "2026-12-24")).toBe("도장 2일째 ✓");
  });
});
