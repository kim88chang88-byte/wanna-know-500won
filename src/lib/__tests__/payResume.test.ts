import { describe, expect, it } from "vitest";
import { PAY_RESUME_KEY, PAY_RESUME_TTL_MS, clearPayResume, savePayResume, takePayResume } from "../payResume";

function mem() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
const R = { fortune: "둘의 궁합", price: "1,000원", premium: true };

describe("결제 뒤 원래 메뉴로 돌아가기", () => {
  it("같은 계정이면 한 번만 꺼내요", () => {
    const s = mem();
    savePayResume(s, R, "abc", 1000);
    expect(takePayResume(s, "abc", 2000)).toEqual(R);
    expect(takePayResume(s, "abc", 2000)).toBeNull();
  });
  it("다른 계정이면 버려요", () => {
    const s = mem();
    savePayResume(s, R, "abc", 1000);
    expect(takePayResume(s, "xyz", 2000)).toBeNull();
    expect(takePayResume(s, "abc", 2000)).toBeNull(); // 이미 지워짐
  });
  it("표식이 없는 계정끼리는 맞아요", () => {
    const s = mem();
    savePayResume(s, R, null, 1000);
    expect(takePayResume(s, undefined, 2000)).toEqual(R);
  });
  it("30분이 지나면 버려요", () => {
    const s = mem();
    savePayResume(s, R, "abc", 1000);
    expect(takePayResume(s, "abc", 1000 + PAY_RESUME_TTL_MS + 1)).toBeNull();
  });
  it("없거나 이상하면 null", () => {
    const s = mem();
    expect(takePayResume(s, "abc")).toBeNull();
    s.setItem(PAY_RESUME_KEY, "not json");
    expect(takePayResume(s, "abc")).toBeNull();
    s.setItem(PAY_RESUME_KEY, JSON.stringify({ fortune: "", price: "1", tag: "abc", at: Date.now() }));
    expect(takePayResume(s, "abc")).toBeNull();
    expect(takePayResume(null, "abc")).toBeNull();
  });
  it("지우면 아무것도 안 나와요", () => {
    const s = mem();
    savePayResume(s, R, "abc", 1000);
    clearPayResume(s);
    expect(takePayResume(s, "abc", 1500)).toBeNull();
  });
});
