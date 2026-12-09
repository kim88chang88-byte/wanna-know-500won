import { describe, expect, it } from "vitest";
import { reviewConfig, reviewCredentialsMatch, reviewUserId } from "../auth/reviewLogin";

const S = "s".repeat(32);
const cfg = { id: "reviewer", password: "correct-horse-battery" };

describe("reviewLogin", () => {
  it("두 환경변수가 모두 있고 충분히 길 때만 켜져요", () => {
    expect(reviewConfig({})).toBeNull();
    expect(reviewConfig({ REVIEW_LOGIN_ID: "reviewer" })).toBeNull();
    expect(reviewConfig({ REVIEW_LOGIN_ID: "reviewer", REVIEW_LOGIN_PASSWORD: "short" })).toBeNull();
    expect(reviewConfig({ REVIEW_LOGIN_ID: "ab", REVIEW_LOGIN_PASSWORD: "correct-horse-battery" })).toBeNull();
    expect(reviewConfig({ REVIEW_LOGIN_ID: " reviewer ", REVIEW_LOGIN_PASSWORD: "correct-horse-battery" })).toEqual(cfg);
  });
  it("아이디와 비밀번호가 둘 다 맞아야 해요", () => {
    expect(reviewCredentialsMatch(cfg, "reviewer", "correct-horse-battery", S)).toBe(true);
    expect(reviewCredentialsMatch(cfg, " reviewer ", "correct-horse-battery", S)).toBe(true);
    expect(reviewCredentialsMatch(cfg, "reviewer", "wrong", S)).toBe(false);
    expect(reviewCredentialsMatch(cfg, "other", "correct-horse-battery", S)).toBe(false);
    expect(reviewCredentialsMatch(cfg, undefined, undefined, S)).toBe(false);
    expect(reviewCredentialsMatch(cfg, 1, {}, S)).toBe(false);
  });
  it("심사 계정 번호는 r_ 로 시작하고 다른 로그인과 겹치지 않아요", () => {
    const id = reviewUserId(S);
    expect(id).toMatch(/^r_[A-Za-z0-9_-]{22}$/);
    expect(reviewUserId("t".repeat(32))).not.toBe(id);
  });
});
