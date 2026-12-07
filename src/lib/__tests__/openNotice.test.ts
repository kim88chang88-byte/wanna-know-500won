import { describe, expect, it } from "vitest";
import { shouldShowOpenNotice } from "../openNotice";

describe("정식 오픈 안내 팝업", () => {
  it("처음이거나 다른 날 숨겼으면 보여 주고, 오늘 숨겼으면 감춰요", () => {
    expect(shouldShowOpenNotice(null, "2026-12-08")).toBe(true);
    expect(shouldShowOpenNotice("2026-12-07", "2026-12-08")).toBe(true);
    expect(shouldShowOpenNotice("2026-12-08", "2026-12-08")).toBe(false);
  });
});
