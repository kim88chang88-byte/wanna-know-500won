import { describe, expect, it } from "vitest";
import { PREMIUM_PACK_SENTENCE, pebbleFirst } from "@/lib/priceCopy";
import { ZODIACS, zodiacBySlug, zodiacTitle } from "@/lib/zodiac";

describe("띠별 페이지 문구", () => {
  it("12개이고 주소(slug)가 겹치지 않으며 연도는 주소에 넣지 않는다", () => {
    expect(ZODIACS.length).toBe(12);
    expect(new Set(ZODIACS.map((z) => z.slug)).size).toBe(12);
    for (const z of ZODIACS) {
      expect(/^[a-z]+$/.test(z.slug)).toBe(true);
      expect(z.summary.length).toBeGreaterThan(10);
      expect(z.caution.length).toBeGreaterThan(10);
    }
  });
  it("제목에 검색어(연도+띠+운세)가 들어간다", () => {
    expect(zodiacTitle(zodiacBySlug("rat")!)).toBe("2027년 쥐띠 운세");
    expect(zodiacBySlug("nope")).toBeUndefined();
  });
});

describe("가격 표기", () => {
  it("조약돌을 앞에, 원 단위는 뒤에 쓴다", () => {
    expect(pebbleFirst(1)).toBe("조약돌 1개 (500원)");
    expect(pebbleFirst(2)).toBe("조약돌 2개 (1,000원)");
    expect(pebbleFirst(19)).toBe("조약돌 19개 (9,500원)");
  });
  it("프리미엄 안내 문장이 두 금액의 관계를 말한다", () => {
    expect(PREMIUM_PACK_SENTENCE).toContain("조약돌 19개 (9,500원)");
    expect(PREMIUM_PACK_SENTENCE).toContain("조약돌 22개 (9,000원) 패키지");
    expect(PREMIUM_PACK_SENTENCE).toContain("조약돌 3개가 남아요");
  });
});

import { cardLine, shareUrl, wrapLines, SHARE_TEXT } from "@/components/landing/TeaserShare";

describe("비로그인 공유 카드", () => {
  it("한마디에서 이모지와 따옴표를 빼고 공백을 정리한다", () => {
    expect(cardLine("“오늘은 내 페이스가 제일 잘 맞는 날이야 🌿”")).toBe("오늘은 내 페이스가 제일 잘 맞는 날이야");
  });
  it("가로 폭을 넘는 글은 여러 줄로 나눈다", () => {
    const lines = wrapLines((s) => s.length * 10, "오늘은 네 기운을 살려 주는 날이라 말이 술술 풀려", 120);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => l.length * 10 <= 120)).toBe(true);
  });
  it("공유 주소에 utm_source=share 가 붙고, 추천 코드는 있을 때만 붙는다", () => {
    expect(shareUrl("https://doyusaju.com", null)).toContain("utm_source=share");
    expect(shareUrl("https://doyusaju.com", null)).not.toContain("ref=");
    expect(SHARE_TEXT).toContain("생일만 넣으면");
  });
});

import { MACHINES } from "@/components/landing/data";
import { TOPICS } from "@/lib/topics";

describe("주제 검색 페이지 문구", () => {
  it("여섯 페이지이고 주소가 겹치지 않으며 연결된 친구 메뉴가 실제로 있다", () => {
    expect(TOPICS.map((t) => t.slug)).toEqual(["newyear", "compat", "love", "money", "career", "health"]);
    expect(new Set(TOPICS.map((t) => t.slug)).size).toBe(TOPICS.length);
    for (const t of TOPICS) {
      expect(MACHINES.some((m) => m.key === t.machine)).toBe(true);
      expect(t.description.length).toBeGreaterThan(30);
      expect(t.sections.length).toBeGreaterThanOrEqual(3);
    }
  });
  it("제목에 검색어가 들어가고 단정하는 말은 쓰지 않는다", () => {
    expect(TOPICS[0].title).toContain("2027년 신년운세");
    expect(TOPICS[1].title).toContain("궁합");
    expect(TOPICS[2].title).toContain("연애운");
    expect(TOPICS[3].title).toContain("재물운");
    expect(TOPICS[4].title).toContain("직업운");
    expect(TOPICS[5].title).toContain("건강운");
    const all = JSON.stringify(TOPICS);
    expect(/반드시|무조건|100%|틀림없이/.test(all)).toBe(false);
  });
  it("재물·직업·건강 페이지는 투자·의료·채용 결과를 약속하지 않고, 전문가 상담을 안내한다", () => {
    const by = (s: string) => JSON.stringify(TOPICS.find((t) => t.slug === s));
    expect(by("money")).toMatch(/전문가와 꼭 상의/);
    expect(by("health")).toMatch(/의학적 진단이나 치료를 대신하지 않아요/);
    expect(by("health")).toMatch(/병원이나 전문가/);
    expect(by("career")).toMatch(/예언이 아니에요/);
    expect(/수익|원금|보장|완치|치료해|합격합니다|승진합니다/.test(JSON.stringify(TOPICS.slice(3)).replace(/치료를 대신하지 않아요/g, ""))).toBe(false);
  });
  it("시리즈 주소가 사이트맵에 들어가고 연결 메뉴가 주제와 맞는다", async () => {
    const sm = (await import("@/app/sitemap")).default().map((e) => e.url);
    for (const s of ["money", "career", "health"]) expect(sm.some((u) => u.endsWith(`/${s}`)), s).toBe(true);
    expect(TOPICS.find((t) => t.slug === "money")?.machine).toBe("machine-money");
    expect(TOPICS.find((t) => t.slug === "career")?.machine).toBe("machine-success");
    expect(TOPICS.find((t) => t.slug === "health")?.machine).toBe("machine-health");
  });
});

import { buildFeed, kakaoShareEnabled } from "@/lib/kakaoShare";

describe("카카오톡 공유", () => {
  it("피드 카드에 한마디·링크·대표 이미지가 들어가고 긴 글은 줄인다", () => {
    const f = buildFeed("가".repeat(200), "https://doyusaju.com/?utm_source=kakao", "https://doyusaju.com/images/og-share.jpg");
    expect(f.content.title).toBe("오늘 내 운세 한마디");
    expect(f.content.description.length).toBeLessThanOrEqual(118);
    expect(f.content.link.webUrl).toContain("utm_source=kakao");
    expect(f.content.imageUrl.startsWith("https://")).toBe(true);
    expect(f.buttons[0].link.mobileWebUrl).toContain("utm_source=kakao");
  });
  it("키가 없으면 버튼을 보여 주지 않는다", () => {
    const before = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    delete process.env.NEXT_PUBLIC_KAKAO_JS_KEY;
    expect(kakaoShareEnabled()).toBe(false);
    if (before) process.env.NEXT_PUBLIC_KAKAO_JS_KEY = before;
  });
});
