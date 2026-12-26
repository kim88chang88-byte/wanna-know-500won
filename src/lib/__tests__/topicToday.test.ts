import { describe, expect, it } from "vitest";
import { rememberDay, TODAY_SEEN_KEY, todayKey, todayTopicOf, topicToday, type TodayTopic } from "@/lib/daily/topicToday";
import { calculateSaju } from "@/lib/saju/calculate";

const chart = calculateSaju({ year: 1995, month: 3, day: 14, hour: null, minute: null, calendar: "solar", isLeapMonth: false, gender: "female" });
const TOPICS: TodayTopic[] = ["success", "money", "love", "health"];
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("오늘의 주제 운세", () => {
  it("하루 단위가 아닌 운세에는 카드가 없어요", () => {
    expect(todayTopicOf("2027 신년운")).toBeNull();
    expect(todayTopicOf("둘의 궁합")).toBeNull();
    expect(todayTopicOf("연애·결혼운")).toBe("love");
    expect(todayTopicOf("재물운")).toBe("money");
  });

  it("같은 날은 같고, 날마다 달라지며, 점수는 55~98 이에요", () => {
    for (const topic of TOPICS) {
      const all = days.map((d) => topicToday(chart, "female", topic, d));
      expect(topicToday(chart, "female", topic, days[0])).toEqual(all[0]);
      expect(all.every((x) => x.score >= 55 && x.score <= 98 && x.reason && x.caution && x.todo)).toBe(true);
      for (let i = 1; i < all.length; i++) expect(all[i].reason).not.toBe(all[i - 1].reason);
      expect(new Set(all.map((x) => x.todo)).size).toBeGreaterThanOrEqual(18);
    }
  });

  it("한국 날짜로 하루를 나눠요", () => {
    expect(todayKey(new Date("2026-12-26T15:30:00Z"))).toBe("2026-12-27");
  });

  it("지난번에 본 날을 돌려주고, 같은 날 다시 봐도 바뀌지 않아요", () => {
    const st = memory();
    expect(rememberDay(st, "a", "money", "2026-12-24")).toBeNull();
    expect(rememberDay(st, "a", "money", "2026-12-27")).toBe("2026-12-24");
    expect(rememberDay(st, "a", "money", "2026-12-27")).toBe("2026-12-24");
    expect(rememberDay(st, "a", "love", "2026-12-27")).toBeNull();
    expect(rememberDay(st, "b", "money", "2026-12-27")).toBeNull();
  });

  it("저장 값에 생년월일을 남기지 않아요", () => {
    const st = memory();
    rememberDay(st, "1995|3|14|female", "money", "2026-12-27");
    expect(st.getItem(TODAY_SEEN_KEY)).not.toContain("1995");
  });
});
