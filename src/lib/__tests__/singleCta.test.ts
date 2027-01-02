import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TRACK_EVENTS } from "@/lib/visitTrack";

const preview = readFileSync("src/components/landing/PreviewLanding.tsx", "utf8");
const teaser = readFileSync("src/components/landing/BirthdayTeaser.tsx", "utf8");

describe("한마디 뒤 CTA는 뽑기 하나", () => {
  it("미리보기 랜딩: 뽑기 링크가 질문보다 먼저, 프리미엄 링크는 없음", () => {
    expect(preview.indexOf('data-testid="preview-draw"')).toBeGreaterThan(-1);
    expect(preview.indexOf('data-testid="preview-draw"')).toBeLessThan(preview.indexOf('data-testid="preview-question"'));
    expect(preview).not.toContain('data-testid="preview-premium"');
    expect(preview).toContain('<details');
  });
  it("홈 티저: 뽑기 버튼이 먼저, 질문 고르기는 접힘", () => {
    expect(teaser.indexOf('data-testid="teaser-draw"')).toBeLessThan(teaser.indexOf('data-testid="teaser-ask"'));
    expect(teaser).toMatch(/<details[\s\S]*data-testid="teaser-ask"|data-testid="teaser-ask"[\s\S]*<summary/);
  });
  it("새 추적 이벤트 등록", () => {
    for (const e of ["lp_ask_open", "teaser_ask_open"]) {
      expect(TRACK_EVENTS).toContain(e);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
    }
  });
});
