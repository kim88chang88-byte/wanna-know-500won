import { describe, expect, it } from "vitest";
import { PREMIUM_PACK_SENTENCE, wonFirst } from "@/lib/priceCopy";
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
  it("원 단위를 앞에, 조약돌은 뒤에 쓴다", () => {
    expect(wonFirst(1)).toBe("500원 (조약돌 1개)");
    expect(wonFirst(2)).toBe("1,000원 (조약돌 2개)");
    expect(wonFirst(19)).toBe("9,500원 (조약돌 19개)");
  });
  it("프리미엄 안내 문장이 두 금액의 관계를 말한다", () => {
    expect(PREMIUM_PACK_SENTENCE).toContain("9,500원(조약돌 19개)");
    expect(PREMIUM_PACK_SENTENCE).toContain("9,000원 패키지(조약돌 22개)");
    expect(PREMIUM_PACK_SENTENCE).toContain("조약돌 3개가 남아요");
  });
});
