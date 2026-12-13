import { describe, expect, it } from "vitest";
import { OPEN_NOTICE_VERSION, shouldShowOpenNotice } from "../openNotice";

describe("정식 오픈 안내 팝업", () => {
  it("처음이거나 안내 내용이 바뀌었으면 보여 주고, 같은 안내를 이미 닫았으면 감춰요", () => {
    expect(shouldShowOpenNotice(null, "2026-12-08")).toBe(true);
    expect(shouldShowOpenNotice("옛 안내", "2026-12-08")).toBe(true);
    expect(shouldShowOpenNotice(OPEN_NOTICE_VERSION, "2026-12-08")).toBe(false);
    expect(shouldShowOpenNotice(OPEN_NOTICE_VERSION, "2027-01-01")).toBe(false);
  });
});
