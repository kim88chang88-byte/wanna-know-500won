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
    expect(r.places.find((p) => p.place === "메뉴 버튼")).toMatchObject({ views: 0, clicks: 3, rate: null });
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

describe("카카오 채널 후속: 보관함 카드·경로별 표", () => {
  it("보관함 이벤트도 기록 규칙에 맞고 퍼널 라벨이 있다", () => {
    for (const e of ["kakao_view_vault", "kakao_add_vault"]) {
      expect(isTrackEvent(e), e).toBe(true);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
      expect(FUNNEL_STEPS.some((s) => s.key === e), e).toBe(true);
    }
    expect(readFileSync("src/components/vault/VaultApp.tsx", "utf8")).toContain('<KakaoChannelCard place="vault" />');
  });
  it("자리별 표에 보관함이 들어가고, 경로별로는 본 사람 순으로 센다", async () => {
    const { kakaoBySrc } = await import("@/lib/admin/kakaoStats");
    const rows = [
      { src: "direct", event: "kakao_view", n: 30 }, { src: "direct", event: "kakao_add", n: 3 },
      { src: "utm:insta_story", event: "kakao_view", n: 50 }, { src: "utm:insta_story", event: "kakao_add", n: 10 },
      { src: "direct", event: "kakao_view_vault", n: 99 },
    ];
    const by = kakaoBySrc(rows);
    expect(by.map((r) => r.src)).toEqual(["utm:insta_story", "direct"]);
    expect(by[0]).toMatchObject({ views: 50, clicks: 10, rate: 20 });
    expect(kakaoRates([{ src: "d", event: "kakao_view_vault", n: 4 }, { src: "d", event: "kakao_add_vault", n: 1 }]).places.find((p) => p.place === "보관함 카드")).toMatchObject({ views: 4, clicks: 1, rate: 25 });
  });
  it("카카오 채널 추가를 광고 수신 동의로 다루는 코드가 없다(발송 경로 없음)", () => {
    const card = readFileSync("src/components/landing/KakaoChannelCard.tsx", "utf8");
    expect(card).not.toMatch(/consent|동의|fetch\(|sendMessage|알림톡|친구톡/);
  });
});
