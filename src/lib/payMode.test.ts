import { describe, expect, it } from "vitest";
import { payLive } from "./payMode";

describe("payLive", () => {
  it("true 일 때만 켜져요", () => {
    expect(payLive({ NEXT_PUBLIC_TOSS_PUBLIC: "true" })).toBe(true);
    expect(payLive({ NEXT_PUBLIC_TOSS_PUBLIC: "1" })).toBe(false);
    expect(payLive({})).toBe(false);
  });
});
