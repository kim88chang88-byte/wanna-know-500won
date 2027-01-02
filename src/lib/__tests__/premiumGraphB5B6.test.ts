import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const src = readFileSync("src/components/premium/PremiumBook.tsx", "utf8");

describe("프리미엄 인연 그래프·한자 타일 (B5·B6)", () => {
  it("기운 흐름 그래프는 '지금'·가장 높은 시기 점에 본문과 같은 지수를 적고, 인연(love) 그래프도 같은 범례를 쓴다", () => {
    expect(src).toContain('data-testid="index-label"');
    expect(src).toContain("{p.value}</text>");
    expect(src).not.toContain("{!love && <text x={W / 2} y={H - 6.5}");
  });
  it("달별 막대는 막대 높이와 같은 숫자를 막대 위에 적는다", () => {
    expect(src).toContain('data-testid="month-bar-value"');
    expect(src).toMatch(/Math\.max\(12, Math\.min\(100, r\.bar \?\? 40\)\)/);
  });
  it("돌 타일의 한자·이름·개수 글자는 줄이 바뀌지 않는다", () => {
    expect(src).toMatch(/whitespace-nowrap[^"]*font-serifKr text-\[22px\]/);
    expect(src).toMatch(/whitespace-nowrap font-serifKr text-\[26px\]|whitespace-nowrap[^"]*font-serifKr text-\[26px\]/);
    expect(src).toContain("whitespace-nowrap text-[14px] font-bold text-[#8a5a12]");
  });
});
