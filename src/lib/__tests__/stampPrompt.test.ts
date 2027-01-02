import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shouldOfferStampSave } from "@/lib/stampSync";

describe("도장 저장 권유 카드", () => {
  const today = "2027-01-20";
  it("도장이 2일 미만이면 권하지 않는다", () => {
    expect(shouldOfferStampSave(0, null, today)).toBe(false);
    expect(shouldOfferStampSave(1, null, today)).toBe(false);
    expect(shouldOfferStampSave(2, null, today)).toBe(true);
  });
  it("'나중에'를 누른 뒤 14일 동안은 조용하고, 그 뒤에 다시 권한다", () => {
    expect(shouldOfferStampSave(5, "2027-01-20", today)).toBe(false);
    expect(shouldOfferStampSave(5, "2027-01-07", today)).toBe(false);
    expect(shouldOfferStampSave(5, "2027-01-06", today)).toBe(true);
  });
  it("이상한 기록이면 처음 보는 것으로 본다", () => {
    expect(shouldOfferStampSave(5, "abc", today)).toBe(true);
    expect(shouldOfferStampSave(5, "2099-01-01", today)).toBe(true);
  });
  it("카드는 저장 범위(날짜만)·끄는 법을 밝히고, 눌렀을 때만 기존 저장 경로를 쓴다", () => {
    const c = readFileSync("src/components/landing/StampSavePrompt.tsx", "utf8");
    expect(c).toContain("도장 받은 날짜만");
    expect(c).toContain("끄고 지울 수");
    expect(c).toContain("stamp.onSave?.()");
    expect(c).not.toMatch(/useEffect\([^)]*onSave/);
  });
});
