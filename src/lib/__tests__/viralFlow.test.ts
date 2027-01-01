import { describe, expect, it } from "vitest";
import { createSessionToken } from "@/lib/auth/session";
import { CHAT_LOGIN_REDIRECT, chatLoginRedirect } from "@/lib/chatGate";
import { zodiacFromUtm, zodiacHeadline } from "@/lib/previewLanding";
import { ZODIACS } from "@/lib/zodiac";

describe("utm_source 에서 띠 읽기", () => {
  it("스토리 링크 표기에서 띠를 읽어요", () => {
    expect(zodiacFromUtm("ig_story_monkey_0101")?.name).toBe("원숭이");
    expect(zodiacFromUtm("ig_story_dog_0101")?.name).toBe("개");
    expect(zodiacFromUtm("IG-Profile-Tiger")?.name).toBe("호랑이");
  });
  it("12띠 영어 이름이 모두 읽혀요", () => {
    for (const z of ZODIACS) expect(zodiacFromUtm(`ig_story_${z.slug}_0101`)?.slug).toBe(z.slug);
  });
  it("별칭과 한글 표기도 읽어요", () => {
    expect(zodiacFromUtm("ig_story_sheep_0101")?.slug).toBe("goat");
    expect(zodiacFromUtm("스토리_원숭이띠_0101")?.slug).toBe("monkey");
  });
  it("띠 이름과 똑같은 덩어리만 읽어요 (다른 낱말 속 글자는 안 읽어요)", () => {
    expect(zodiacFromUtm("ig_box_0101")).toBeNull();
    expect(zodiacFromUtm("threads_doghouse")).toBeNull();
  });
  it("띠가 없거나 둘 이상 섞였거나 이상한 값이면 null 이라 기존 문구를 써요", () => {
    expect(zodiacFromUtm("ig_story_0101")).toBeNull();
    expect(zodiacFromUtm("ig_story_dog_pig_0101")).toBeNull();
    expect(zodiacFromUtm("")).toBeNull();
    expect(zodiacFromUtm(undefined)).toBeNull();
    expect(zodiacFromUtm(["dog"])).toBeNull();
  });
  it("제목은 '2027년 ○○띠, 네 흐름은 어때?' 이고 '띠님' 표기는 쓰지 않아요", () => {
    const monkey = ZODIACS.find((z) => z.slug === "monkey")!;
    expect(zodiacHeadline(monkey)).toBe("2027년 원숭이띠, 네 흐름은 어때?");
    for (const z of ZODIACS) expect(zodiacHeadline(z)).not.toContain("띠님");
  });
});

describe("상담실 로그인 확인(서버)", () => {
  const secret = "a".repeat(40);
  it("쿠키가 없거나 위조면 로그인 화면으로 보내요", () => {
    expect(chatLoginRedirect(undefined, secret)).toBe(CHAT_LOGIN_REDIRECT);
    expect(chatLoginRedirect("abc.def", secret)).toBe(CHAT_LOGIN_REDIRECT);
  });
  it("비밀키가 없으면 누구도 통과시키지 않아요", () => {
    const token = createSessionToken({ sub: "1", exp: Math.floor(Date.now() / 1000) + 600 }, secret);
    expect(chatLoginRedirect(token, undefined)).toBe(CHAT_LOGIN_REDIRECT);
  });
  it("올바른 로그인 쿠키면 그대로 보여 줘요", () => {
    const token = createSessionToken({ sub: "1", exp: Math.floor(Date.now() / 1000) + 600 }, secret);
    expect(chatLoginRedirect(token, secret)).toBeNull();
  });
});
