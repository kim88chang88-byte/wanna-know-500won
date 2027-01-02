import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const hero = readFileSync("src/components/landing/HeroMotion.tsx", "utf8");
const sections = readFileSync("src/components/landing/Sections.tsx", "utf8");
const FILE = "public/images/hero-hanbok-newyear.jpg";

/** JPEG 의 가로·세로(SOF 표식)를 읽어요 */
function jpegSize(b: Buffer): { w: number; h: number } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xff) {
      i++;
      continue;
    }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

describe("대문은 한복 새해 인사 그림", () => {
  it("파일이 실제 JPEG 이고 코드의 크기와 같아요", () => {
    expect(existsSync(FILE)).toBe(true);
    const b = readFileSync(FILE);
    const s = jpegSize(b);
    expect(s).toEqual({ w: 720, h: 309 });
    expect(hero).toContain("HERO_W = 720");
    expect(hero).toContain("HERO_H = 309");
    expect(b.length).toBeLessThan(200 * 1024);
  });
  it("확장자와 내용이 맞아요(.gif 로 된 JPEG 를 쓰지 않아요)", () => {
    expect(hero).toContain('"/images/hero-hanbok-newyear.jpg"');
    expect(existsSync("public/images/counselors/54801_25_28gj.gif")).toBe(false);
    expect(existsSync("public/images/counselors/group-hanbok.gif")).toBe(false);
  });
  it("크리스마스 영상·그림을 대문에서 쓰지 않아요", () => {
    for (const src of [hero, sections]) expect(src).not.toMatch(/hero-motion|open-grand|hero\.jpg|snow\//);
  });
  it("원래 비율 그대로(잘라 내는 object-cover/aspect-video 없음), 즉시 로딩, 대체 글", () => {
    expect(hero).not.toMatch(/object-cover|aspect-video/);
    expect(hero).toContain('loading="eager"');
    expect(hero).toContain("한복");
    expect(hero).toContain("복주머니");
  });
  it("뒤 흐린 배경도 같은 그림이에요", () => {
    expect(sections).toContain("src={HERO_SRC}");
  });
});
