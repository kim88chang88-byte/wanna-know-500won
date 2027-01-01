import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { kakaoRates } from "@/lib/admin/kakaoStats";
import { FUNNEL_STEPS, TRACK_EVENTS, isTrackEvent } from "@/lib/visitTrack";

describe("카카오 채널 친구 확보 측정", () => {
  const events = ["kakao_view", "kakao_view_result", "kakao_view_chat", "kakao_add_result", "kakao_add_chat", "kakao_add_menu"];
  it("새 이벤트는 기록 규칙에 맞고 관리자 퍼널에 이름이 있다", () => {
    for (const e of events) {
      expect(isTrackEvent(e), e).toBe(true);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
      expect(FUNNEL_STEPS.some((s) => s.key === e), e).toBe(true);
    }
    expect(TRACK_EVENTS).toContain("kakao_add");
  });
  it("누른 비율은 본 사람 기준, 자리별로 나뉜다(건수 우선)", () => {
    const rows = [
      { src: "direct", event: "kakao_view_result", n: 40 },
      { src: "utm:insta_story", event: "kakao_view_result", n: 10 },
      { src: "direct", event: "kakao_add_result", n: 5 },
      { src: "direct", event: "kakao_view_chat", n: 20 },
      { src: "direct", event: "kakao_add_chat", n: 1 },
      { src: "direct", event: "kakao_add_menu", n: 3 },
      { src: "direct", event: "kakao_view", n: 60 },
      { src: "direct", event: "kakao_add", n: 9 },
    ];
    const r = kakaoRates(rows);
    expect(r.places[0]).toMatchObject({ views: 50, clicks: 5, rate: 10 });
    expect(r.places[1]).toMatchObject({ views: 20, clicks: 1, rate: 5 });
    expect(r.places[2]).toMatchObject({ views: 0, clicks: 3, rate: null });
    expect(r.total).toMatchObject({ views: 60, clicks: 9, rate: 15 });
  });
  it("기록이 없으면 비율은 계산하지 않는다", () => {
    expect(kakaoRates([]).total).toMatchObject({ views: 0, clicks: 0, rate: null });
  });
  it("카드는 광고성 알림을 약속하지 않고, 도란톡 화면에도 붙어 있다", () => {
    const card = readFileSync("src/components/landing/KakaoChannelCard.tsx", "utf8");
    expect(card).not.toMatch(/알림|소식을 보내|메시지를 보내|혜택/);
    expect(readFileSync("src/components/chat/ChatHome.tsx", "utf8")).toContain('<KakaoChannelCard place="chat" />');
  });
});
