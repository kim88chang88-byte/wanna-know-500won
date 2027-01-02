import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const hero = readFileSync("src/components/landing/HeroMotion.tsx", "utf8");
const sections = readFileSync("src/components/landing/Sections.tsx", "utf8");

describe("대문은 한복 단체 그림", () => {
  it("승인된 한복 단체 그림(정지 webp)과 그 그림으로 만든 GIF 파일이 있어요", () => {
    expect(hero).toContain('"/images/counselors/group.webp"');
    expect(hero).toContain('"/images/counselors/group-hanbok.gif"');
    expect(existsSync("public/images/counselors/group.webp")).toBe(true);
    expect(existsSync("public/images/counselors/group-hanbok.gif")).toBe(true);
  });
  it("GIF 는 움직이는 파일이고(여러 장, 무한 반복) 크기가 적당해요", () => {
    const b = readFileSync("public/images/counselors/group-hanbok.gif");
    expect(b.subarray(0, 6).toString("latin1")).toMatch(/^GIF8[79]a$/);
    expect(b.readUInt16LE(6)).toBe(960);
    expect(b.readUInt16LE(8)).toBe(540);
    // 화면 설명 블록 수 = 장 수 (0x21 0xF9 0x04 ...)
    let frames = 0;
    for (let i = 0; i < b.length - 3; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 0x04) frames++;
    expect(frames).toBeGreaterThanOrEqual(24);
    // 무한 반복(NETSCAPE2.0 루프 0)
    expect(b.includes(Buffer.from("NETSCAPE2.0"))).toBe(true);
    expect(b.length).toBeLessThan(3 * 1024 * 1024);
  });
  it("움직임 줄이기를 켜면 정지 그림을 보여 줘요", () => {
    expect(hero).toContain("prefers-reduced-motion: reduce");
    expect(hero).toMatch(/<source[^>]*srcSet=\{HERO_IMAGE\}/);
    expect(hero).toMatch(/<img[\s\S]*src=\{HERO_GIF\}/);
    expect(hero).toContain('loading="eager"');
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
  it("대문 뒤 흐린 배경은 정지 그림이에요(흐려서 움직임이 필요 없어요)", () => {
    expect(sections).toContain("src={HERO_IMAGE}");
  });
});
