import { describe, expect, it } from "vitest";
import { doriFace } from "../doriFace";
import { MACHINES } from "@/components/landing/data";
import { IMAGES } from "@/components/landing/images";

describe("doriFace", () => {
  it("질문지 말풍선 동물이 자판기 카드 동물과 같다", () => {
    for (const m of MACHINES) expect(doriFace(m.fortune), m.fortune).toBe(IMAGES[m.image]);
  });
  it("연애·결혼운은 핑크 판다, 궁합은 판다+도리, 그 밖은 수달", () => {
    expect(doriFace("연애·결혼운")).toBe("/images/friend-panda.webp");
    expect(doriFace("둘의 궁합")).toBe("/images/friend-pair-rabbit.webp");
    expect(doriFace("프리미엄 종합 사주")).toBe("/images/friend-dori-awakened.webp");
  });
});
