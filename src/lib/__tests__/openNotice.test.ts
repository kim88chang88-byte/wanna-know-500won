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

describe("모드별 팝업 버전", () => {
  it("체험 모드와 정식 모드의 버전이 서로 달라요", async () => {
    const { vi } = await import("vitest");
    vi.stubEnv("NEXT_PUBLIC_TOSS_PUBLIC", "true");
    vi.resetModules();
    const live = await import("../openNotice");
    expect(live.OPEN_NOTICE_VERSION).toBe("2026-12-19-grand-open");
    expect(live.OPEN_NOTICE_UNTIL).toBe("2026-12-19");
    expect(live.shouldShowOpenNotice(null, "2026-12-19")).toBe(true);
    expect(live.shouldShowOpenNotice(null, "2026-12-20")).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_TOSS_PUBLIC", "false");
    vi.resetModules();
    const trial = await import("../openNotice");
    expect(trial.OPEN_NOTICE_VERSION).toBe("2026-12-14-trial");
    expect(trial.OPEN_NOTICE_UNTIL).toBeNull();
    vi.unstubAllEnvs();
    vi.resetModules();
  });
});
