import { describe, expect, it } from "vitest";
import { MACHINES } from "@/components/landing/data";
import { CONCERN_KEYS } from "@/lib/concernRooms";
import { drawHref, parsePreviewTopic, PREVIEW_LOGIN_NOTE, PREVIEW_TOPIC_INFO, PREVIEW_TOPICS } from "@/lib/previewLanding";
import { FUNNEL_STEPS, isTrackEvent } from "@/lib/visitTrack";

describe("미리보기 랜딩 주제", () => {
  it("주제 이름과 별칭을 받고, 모르는 값·배열·비정상 입력은 기본으로 봐요", () => {
    expect(parsePreviewTopic("love")).toBe("love");
    expect(parsePreviewTopic("LOVE")).toBe("love");
    expect(parsePreviewTopic("이직")).toBe("work");
    expect(parsePreviewTopic("성공운")).toBe("work");
    expect(parsePreviewTopic("<script>")).toBe("general");
    expect(parsePreviewTopic(undefined)).toBe("general");
    expect(parsePreviewTopic("__proto__")).toBe("general");
    expect(parsePreviewTopic("constructor")).toBe("general");
  });

  it("모든 주제가 실제 뽑기 카드와 고민방에 이어져요", () => {
    for (const t of PREVIEW_TOPICS) {
      const info = PREVIEW_TOPIC_INFO[t];
      expect(MACHINES.some((m) => m.key === info.machine)).toBe(true);
      if (info.concern) expect(CONCERN_KEYS).toContain(info.concern);
      expect(drawHref(t)).toBe(`/?pick=${info.machine}`);
    }
  });

  it("이직은 성공운 카드, 연애는 연애운 카드로 가요", () => {
    expect(PREVIEW_TOPIC_INFO.work.machine).toBe("machine-success");
    expect(PREVIEW_TOPIC_INFO.love.machine).toBe("machine-love");
  });

  it("로그인 안내에 하루 3번 무료 문구가 들어가요", () => {
    expect(PREVIEW_LOGIN_NOTE).toContain("하루 3번 무료");
  });

  it("랜딩 전환 기록 이름이 허용되고 관리자 퍼널에 보여요", () => {
    for (const e of ["lp_view", "lp_done", "lp_premium", "lp_draw", "lp_chat"]) {
      expect(isTrackEvent(e)).toBe(true);
      expect(FUNNEL_STEPS.some((s) => s.key === e)).toBe(true);
    }
  });
});

describe("birthTraits", () => {
  it("연주 지지로 띠를, 일간으로 오행을 돌려줘요", async () => {
    const { birthTraits } = await import("@/lib/previewLanding");
    const t = birthTraits({ year: { stem: "甲", branch: "辰" }, day: { stem: "丙", branch: "午" } });
    expect(t?.animal).toBe("용");
    expect(t?.element).toBe("불");
    expect(birthTraits({ year: { stem: "x", branch: "x" }, day: { stem: "丙", branch: "午" } })).toBeNull();
  });
});

describe("todayElement", () => {
  it("오늘 일진의 천간 오행을 돌려줘요", async () => {
    const { todayElement } = await import("@/lib/previewLanding");
    expect(todayElement("丙午")?.name).toBe("불");
    expect(todayElement("戊寅")?.hanja).toBe("土");
    expect(todayElement("무인(戊寅)")?.name).toBe("흙");
    expect(todayElement("??")).toBeNull();
  });
});
