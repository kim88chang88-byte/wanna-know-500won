import { describe, expect, it } from "vitest";
import { payKeyBlocked, payLive } from "../payMode";

describe("정식 오픈 스위치와 결제 안전장치", () => {
  it("스위치가 꺼져 있으면 체험 모드이고 기존 동작을 막지 않아요", () => {
    expect(payLive({})).toBe(false);
    expect(payKeyBlocked({ NEXT_PUBLIC_TOSS_CLIENT_KEY: "test_ck_x" })).toBe(false);
    expect(payKeyBlocked({})).toBe(false);
  });
  it("스위치가 켜졌는데 테스트 키면 막아요", () => {
    expect(payKeyBlocked({ NEXT_PUBLIC_TOSS_PUBLIC: "true", NEXT_PUBLIC_TOSS_CLIENT_KEY: "test_ck_x" })).toBe(true);
  });
  it("스위치가 켜졌는데 키가 없거나 비어 있으면 막아요", () => {
    expect(payKeyBlocked({ NEXT_PUBLIC_TOSS_PUBLIC: "true" })).toBe(true);
    expect(payKeyBlocked({ NEXT_PUBLIC_TOSS_PUBLIC: "true", NEXT_PUBLIC_TOSS_CLIENT_KEY: "  " })).toBe(true);
  });
  it("스위치가 켜지고 라이브 키면 통과해요", () => {
    expect(payKeyBlocked({ NEXT_PUBLIC_TOSS_PUBLIC: "true", NEXT_PUBLIC_TOSS_CLIENT_KEY: "live_ck_x" })).toBe(false);
  });
});
