import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PREVIEW_OPEN_COUNT, PREVIEW_OPEN_PAGES } from "../config";
import { PREMIUM_TOC } from "../toc";
import { PREMIUM_PRICE_LABEL, PREMIUM_PRICE_TEXT } from "@/lib/trialNotice";

describe("프리미엄 무료 범위·가격 표시", () => {
  it("무료로 열리는 쪽은 서문·결론·1장이고, 화면 문구가 그 범위를 말한다", () => {
    const free = PREMIUM_TOC.slice(0, PREVIEW_OPEN_PAGES - 1);
    expect(free.length).toBe(PREVIEW_OPEN_COUNT);
    expect(free.map((t) => t.split(" · ")[0])).toEqual(["서문", "서문", "먼저 결론부터", "제1장"]);
    const page = readFileSync("src/app/premium/page.tsx", "utf8");
    expect(page).toContain("서문·핵심 결론·나의 사주팔자");
    expect(page).not.toContain("나의 성향");
    // 옛 문구가 말한 '나의 성향'(제2장)은 잠금 범위다
    expect(PREMIUM_TOC[PREVIEW_OPEN_PAGES - 1]).toContain("제2장");
  });
  it("가격 표기는 한 문장을 같이 쓴다", () => {
    expect(PREMIUM_PRICE_TEXT).toBe(`조약돌 19개 (${PREMIUM_PRICE_LABEL})`);
    for (const f of ["src/app/premium/page.tsx", "src/components/landing/Sections.tsx", "src/components/premium/PremiumBook.tsx"]) {
      expect(readFileSync(f, "utf8"), f).toContain("PREMIUM_PRICE_TEXT");
      expect(readFileSync(f, "utf8"), f).not.toMatch(/조약돌 19개 \(\$\{PREMIUM_PRICE_LABEL\}\)|조약돌 19개 \(\{PREMIUM_PRICE_LABEL\}\)/);
    }
  });
});
