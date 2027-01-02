import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const hero = readFileSync("src/components/landing/HeroMotion.tsx", "utf8");
const sections = readFileSync("src/components/landing/Sections.tsx", "utf8");
const MP4 = "public/videos/hero-hanbok-newyear.mp4";
const WEBM = "public/videos/hero-hanbok-newyear.webm";
const POSTER = "public/videos/hero-hanbok-newyear-poster.webp";

/** MP4 안 tkhd 에서 영상 가로·세로(16.16 고정소수점)를 읽어요 */
function mp4Size(b: Buffer): { w: number; h: number } | null {
  const i = b.indexOf("tkhd");
  if (i < 0) return null;
  for (let at = i; at < b.length; ) {
    const j = b.indexOf("tkhd", at);
    if (j < 0) break;
    const ver = b[j + 4];
    const base = j + 4 + (ver === 1 ? 88 : 76); // 버전별 너비 위치
    const w = b.readUInt32BE(base) / 65536;
    const h = b.readUInt32BE(base + 4) / 65536;
    if (w > 0 && h > 0) return { w, h };
    at = j + 4;
  }
  return null;
}

/** WebP(VP8 손실) 가로·세로 */
function webpSize(b: Buffer): { w: number; h: number } | null {
  if (b.subarray(0, 4).toString("latin1") !== "RIFF" || b.subarray(8, 12).toString("latin1") !== "WEBP") return null;
  if (b.subarray(12, 16).toString("latin1") !== "VP8 ") return null;
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}

describe("대문은 한복 새해 인사 영상", () => {
  it("첫 장면/대체 그림은 영상에서 뽑은 장면(4.0초, 모두 눈 뜸)이고 영상과 같은 크기·비율이에요", () => {
    const s = webpSize(readFileSync(POSTER));
    expect(s).toEqual({ w: 920, h: 354 });
    expect(s!.w / s!.h).toBeCloseTo(920 / 354, 3);
    expect(hero).toContain("4.0초");
  });
  it("세배 그림(정지 jpg·첨부 gif)은 파일도 참조도 없어요", () => {
    expect(existsSync("public/images/hero-hanbok-newyear.jpg")).toBe(false);
    expect(existsSync("public/images/counselors/54801_25_28gj.gif")).toBe(false);
    for (const src of [hero, sections]) expect(src).not.toMatch(/\.jpg|\.jpeg|54801|\.gif/);
  });
  it("영상(mp4·webm)과 첫 장면 그림이 있고 가벼워요", () => {
    for (const f of [MP4, WEBM, POSTER]) expect(existsSync(f), f).toBe(true);
    expect(statSync(MP4).size).toBeLessThan(1.5 * 1024 * 1024);
    expect(statSync(WEBM).size).toBeLessThan(1.5 * 1024 * 1024);
    expect(statSync(POSTER).size).toBeLessThan(120 * 1024);
  });
  it("mp4 는 920×354 이고 소리 트랙이 없어요", () => {
    const b = readFileSync(MP4);
    expect(b.subarray(4, 8).toString("latin1")).toBe("ftyp");
    expect(mp4Size(b)).toEqual({ w: 920, h: 354 });
    expect(hero).toContain("HERO_W = 920");
    expect(hero).toContain("HERO_H = 354");
    expect(b.includes(Buffer.from("soun"))).toBe(false); // 소리(handler) 없음
  });
  it("재생 설정: 자동재생·소리 없음·반복·playsInline·컨트롤 없음·첫 장면 그림", () => {
    expect(hero).toMatch(/<video[\s\S]*autoPlay[\s\S]*muted[\s\S]*loop[\s\S]*playsInline/);
    expect(hero).not.toMatch(/\bcontrols\b/);
    expect(hero).toContain("poster={HERO_POSTER}");
    expect(hero).toContain("aria-label={HERO_ALT}");
    expect(hero).toContain("vid.current.muted = true");
    expect(hero).toContain("/videos/hero-hanbok-newyear.webm");
    expect(hero).toContain("/videos/hero-hanbok-newyear.mp4");
  });
  it("움직임 줄이기·데이터 절약이면 영상 대신 첫 장면 그림", () => {
    expect(hero).toContain("prefers-reduced-motion: reduce");
    expect(hero).toContain("saveData");
    expect(hero).toMatch(/if \(!play\)[\s\S]*<img src=\{HERO_POSTER\}/);
  });
  it("원래 비율로 자리를 잡아 화면이 흔들리지 않고 잘라 내지 않아요", () => {
    expect(hero).toContain("aspect-[920/354]");
    expect(hero).not.toMatch(/object-cover|aspect-video/);
    expect(hero).toContain("한복");
    expect(hero).toContain("복주머니");
  });
  it("옛 대문 자원(크리스마스·이전 시도)은 쓰지 않아요", () => {
    for (const src of [hero, sections]) expect(src).not.toMatch(/hero-motion\.|open-grand|hero\.jpg|snow\/|group-hanbok|hero-hanbok-newyear\.jpg|54801/);
    expect(existsSync("public/images/hero-hanbok-newyear.jpg")).toBe(false);
    expect(existsSync("public/images/counselors/group-hanbok.gif")).toBe(false);
  });
  it("뒤 흐린 배경은 첫 장면 그림이에요", () => {
    expect(sections).toContain("src={HERO_POSTER}");
  });
});
