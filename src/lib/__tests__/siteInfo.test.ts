import { describe, expect, it } from "vitest";
import { BUSINESS_INFO, businessInfoLines } from "../siteInfo";

describe("사업자 정보 표시", () => {
  const base = { ...BUSINESS_INFO, mailOrderNo: "", phone: "" };
  it("법에서 요구하는 항목이 모두 들어 있어요", () => {
    const labels = businessInfoLines(base, "a@b.c").map(([l]) => l);
    for (const need of ["상호", "대표자", "사업자등록번호", "통신판매업 신고번호", "사업장 주소", "이메일"]) expect(labels).toContain(need);
  });
  it("신고번호가 없으면 준비 중, 전화번호가 없으면 줄을 만들지 않아요", () => {
    const m = new Map(businessInfoLines(base, "a@b.c"));
    expect(m.get("통신판매업 신고번호")).toBe("신고 준비 중");
    expect(m.has("전화")).toBe(false);
  });
  it("값이 있으면 그대로 보여줘요", () => {
    const m = new Map(businessInfoLines({ ...base, mailOrderNo: "제2026-서울강남-0001호", phone: "010-0000-0000" }, "a@b.c"));
    expect(m.get("통신판매업 신고번호")).toBe("제2026-서울강남-0001호");
    expect(m.get("전화")).toBe("010-0000-0000");
  });
  it("등록증 기준 값이에요", () => {
    expect(BUSINESS_INFO.tradeName).toBe("이르름");
    expect(BUSINESS_INFO.registrationNo).toMatch(/^\d{3}-\d{2}-\d{5}$/);
  });
});
