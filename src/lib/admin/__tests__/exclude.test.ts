import { describe, expect, it } from "vitest";
import { EXCLUDE_COOKIE, isExcludedFromStats } from "../exclude";

const req = (cookie?: string) => new Request("https://x.test/api/visit", { headers: cookie ? { cookie } : {} });

describe("관리자 집계 제외", () => {
  it("표시 쿠키가 있으면 제외하고, 일반 방문자는 포함해요", () => {
    expect(isExcludedFromStats(req(`${EXCLUDE_COOKIE}=1`), { AUTH_SECRET: "s" })).toBe(true);
    expect(isExcludedFromStats(req(), { AUTH_SECRET: "s" })).toBe(false);
    expect(isExcludedFromStats(req("wanna500_session=garbage"), { AUTH_SECRET: "s", ADMIN_USER_IDS: "1" })).toBe(false);
  });
});
