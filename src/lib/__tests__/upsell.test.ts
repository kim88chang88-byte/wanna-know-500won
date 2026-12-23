import { describe, expect, it } from "vitest";
import { MACHINES } from "@/components/landing/data";
import { upsellFor } from "../upsell";

describe("500원 풀이 끝 안내", () => {
  it("성공·재물·연애·결혼은 프리미엄 종합 사주로 이어진다", () => {
    expect(upsellFor("성공운").title).toContain("프리미엄 종합 사주");
    expect(upsellFor("재물운").title).toContain("프리미엄 종합 사주");
    expect(upsellFor("연애운").title).toContain("프리미엄 종합 사주");
    expect(upsellFor("결혼운").title).toContain("프리미엄 종합 사주");
  });
  it("신년운·건강운을 포함해 파는 모든 일반 풀이에 안내가 있고, 주제에 맞는 말을 쓴다", () => {
    for (const m of MACHINES.filter((x) => !x.premium)) expect(upsellFor(m.fortune).title).toBe("프리미엄 종합 사주");
    expect(upsellFor("건강운").hooks.join(" ")).toContain("건강");
    expect(upsellFor("2027 신년운").hooks.join(" ")).toContain("달별");
  });
  it("압박하거나 근거 없이 약속하는 말을 쓰지 않는다", () => {
    for (const f of ["성공운", "연애운", "건강운", "2027 신년운", "종합운"]) {
      const u = upsellFor(f);
      const all = [u.title, ...u.hooks].join(" ");
      expect(/(지금 안|놓치|후회|마지막|딱 오늘|100%|반드시|무조건)/.test(all)).toBe(false);
      expect(u.hooks.length).toBe(3);
    }
  });
});
