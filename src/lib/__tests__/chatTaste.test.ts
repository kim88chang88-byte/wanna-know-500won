import { describe, expect, it } from "vitest";
import { containsForbidden } from "@/lib/ai/reading";
import { clearAfterLoginChat } from "@/lib/afterLoginChat";
import { roomCharacter } from "@/lib/chatRooms";
import { saveTaste, takeTaste, tasteAnswer, tasteBirthDate, tasteCtx, tasteQuestions, type Taste } from "@/lib/chatTaste";
import { PREVIEW_TOPICS } from "@/lib/previewLanding";
import { calculateSaju } from "@/lib/saju/calculate";

const today = { year: 2026, month: 12 };
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("상담실 맛보기", () => {
  it("모든 주제·질문·일간에 답이 나오고, 단정·겁주는 말이 없어요", () => {
    for (let day = 1; day <= 10; day++) {
      const chart = calculateSaju({ year: 1995, month: 3, day, calendar: "solar", gender: "female" });
      for (const topic of PREVIEW_TOPICS)
        tasteQuestions(topic).forEach((_, i) => {
          const a = tasteAnswer(chart, topic, i, today)!;
          expect(a).toContain("2027년");
          expect(a.length).toBeLessThanOrEqual(400);
          expect(containsForbidden(a)).toBeNull();
        });
    }
  });

  it("담당 상담가가 주제를 따라가요", () => {
    expect(PREVIEW_TOPICS.map((t) => roomCharacter(tasteCtx(t)).name)).toEqual(["도리", "몽실이", "룡이", "보름이", "도리", "도리"]);
  });

  it("20분 안에 한 번만 이어지고, 다른 로그인 흐름이 시작되면 지워져요", () => {
    const t: Taste = { topic: "work", question: tasteQuestions("work")[1], answer: "답", line: "" };
    const s = mem();
    saveTaste(s, t, "1995-03-14", 1000);
    expect(takeTaste(s, 2000)).toEqual(t);
    expect(takeTaste(s, 2000)).toBeNull();
    expect(tasteBirthDate(s, 2000)).toBe("1995-03-14");
    expect(tasteBirthDate(s, 1000 + 21 * 60 * 1000)).toBe("");
    saveTaste(s, t, "1995-03-14", 1000);
    clearAfterLoginChat(s);
    expect(takeTaste(s, 2000)).toBeNull();
    saveTaste(s, { ...t, question: "아무 말" }, "1995-03-14", 1000);
    expect(takeTaste(s, 2000)).toBeNull();
  });
});
