import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const hero = readFileSync("src/components/landing/HeroMotion.tsx", "utf8");
const sections = readFileSync("src/components/landing/Sections.tsx", "utf8");

describe("대문은 한복 단체 그림", () => {
  it("승인된 한복 단체 그림 파일을 써요", () => {
    expect(hero).toContain('"/images/counselors/group.webp"');
    expect(existsSync("public/images/counselors/group.webp")).toBe(true);
  });
  it("크리스마스 영상·그림을 대문에서 쓰지 않아요", () => {
    for (const src of [hero, sections]) {
      expect(src).not.toMatch(/hero-motion|open-grand|hero\.jpg|snow\//);
    }
  });
  it("대체 글과 크기(16:9, 640×360)가 있어요", () => {
    expect(hero).toContain("한복");
    expect(hero).toContain("width={640}");
    expect(hero).toContain("height={360}");
    expect(hero).toContain("aspect-video");
  });
  it("대문 뒤 흐린 배경도 같은 그림이에요", () => {
    expect(sections).toContain("src={HERO_IMAGE}");
  });
});
