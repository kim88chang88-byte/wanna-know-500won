import { describe, expect, it } from "vitest";
import { rememberDay, TODAY_SEEN_KEY, todayKey, todayStatement, todayTopicOf, topicToday, type TodayTopic } from "@/lib/daily/topicToday";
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

  it("도리 한마디 문장: 점수·오행(한글+한자)·때가 있는 행동, 띠 호칭 없이 반말", () => {
    for (const topic of TOPICS) {
      for (const d of days) {
        const t = topicToday(chart, "female", topic, d);
        const st = todayStatement(t, "성공운", d);
        const text = `${st.intro} ${st.element?.label ?? ""}${st.rest} ${st.action}`;
        expect(st.intro).toBe(`오늘의 성공운은 ${t.score}점이야.`);
        expect(st.element?.label).toMatch(/^(나무\(木\)|불\(火\)|흙\(土\)|쇠\(金\)|물\(水\)) 기운$/);
        expect(st.action).toMatch(/^(아침에|오후에|저녁에) ‘.+’ 한번 해 봐!$/);
        expect(text).not.toMatch(/띠님|띠/);
        expect(text).not.toMatch(/(해요|이에요|예요|세요)[.!?]/);
        expect(todayStatement(t, "성공운", d)).toEqual(st);
      }
    }
  });

  it("성별을 모르면 연애운 가산점 없이 계산해요", () => {
    const d = days[0];
    const none = topicToday(chart, null, "love", d).score;
    const scores = [topicToday(chart, "male", "love", d).score, topicToday(chart, "female", "love", d).score];
    expect(scores.some((x) => x >= none)).toBe(true);
    expect(none).toBeGreaterThanOrEqual(55);
  });
});
