import { describe, expect, it } from "vitest";
import { beltCardStyle, beltCenterIndex, beltOffset, beltTargetPos } from "./beltMath";

describe("운세 카드 벨트 계산", () => {
  it("가운데 카드는 오프셋 0, 양옆은 ±1", () => {
    expect(beltOffset(0, 0)).toBe(0);
    expect(beltOffset(1, 0)).toBe(1);
    expect(beltOffset(5, 0)).toBe(-1);
  });
  it("앞뒤로 계속 돌려도 가운데 번호가 0~5 안에 있어요", () => {
    expect(beltCenterIndex(-1)).toBe(5);
    expect(beltCenterIndex(7)).toBe(1);
    expect(beltCenterIndex(2.4)).toBe(2);
  });
  it("눌린 카드로는 가까운 방향으로 돌아요", () => {
    expect(beltTargetPos(5, 0)).toBe(-1);
    expect(beltTargetPos(1, 0)).toBe(1);
    expect(beltTargetPos(0, 6)).toBe(6);
  });
  it("가운데만 컬러, 멀어질수록 흑백·어두움", () => {
    const c = beltCardStyle(0);
    expect(c.filter).toBe("grayscale(0.00) brightness(1.00)");
    expect(c.transform).toContain("scale(1.200)");
    expect(beltCardStyle(1).transform).toContain("scale(1.000)");
    expect(c.focus).toBe(1);
    const s = beltCardStyle(1);
    expect(s.filter).toContain("grayscale(1.00)");
    expect(s.focus).toBe(0);
    expect(beltCardStyle(3).opacity).toBe(0);
  });
});
