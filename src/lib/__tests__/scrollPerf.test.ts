import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("스크롤 가벼움 1차", () => {
  it("하단 탭바·상단 헤더·상담 입력줄에는 배경 흐림(backdrop-blur)이 없어요", () => {
    for (const p of ["../../components/landing/BottomTabs.tsx", "../../components/landing/Sections.tsx", "../../components/legal/Legal.tsx", "../../app/premium/page.tsx"]) {
      expect(read(p)).not.toMatch(/backdrop-blur/);
    }
    expect(read("../../components/chat/ChatApp.tsx")).not.toMatch(/bg-hanok-cream\/95[^"]*backdrop-blur"/);
  });
  it("자동재생 영상은 화면 밖에서 멈춰요", () => {
    expect(read("../../components/landing/HeroMotion.tsx")).toContain("usePauseOffscreen");
    expect(read("../../components/landing/DoriStarMotion.tsx")).toContain("usePauseOffscreen");
    expect(read("../../components/landing/Sections.tsx")).toContain("<OffscreenVideo");
    expect(read("../../components/landing/OffscreenVideo.tsx")).toContain("usePauseOffscreen");
  });
  it("눈 배경은 폰에서 1/3만 보이고 환경변수로 끌 수 있어요", () => {
    expect(read("../../app/globals.css")).toMatch(/max-width: 640px\) \{\s*\.snow-box > \.snow-item:not\(:nth-child\(3n \+ 1\)\)/);
    expect(read("../../components/landing/SnowBackground.tsx")).toContain("NEXT_PUBLIC_SNOW_OFF");
  });
});
