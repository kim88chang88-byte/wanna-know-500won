import { describe, expect, it } from "vitest";
import { SUBJECT_GATE } from "@/lib/ai/chat";
import { DAILY_QUESTIONS, isDailyQuestion, resultQuestions } from "../chatQuestions";

describe("상담실 추천 질문", () => {
  it("풀이 종류에 맞는 이름과 질문 3개를 줘요", () => {
    expect(resultQuestions("재물운").name).toBe("재물운");
    expect(resultQuestions("성공·재물운").name).toBe("성공운");
    expect(resultQuestions("연애·결혼운").name).toBe("연애·결혼운");
    expect(resultQuestions("2027 신년운").name).toBe("신년운");
    expect(resultQuestions("모르는 이름").name).toBe("풀이");
  });
  it("누르면 바로 답이 나오게, '다른 사람 이야기'로 되묻는 말이 들어 있지 않아요", () => {
    const all = [...DAILY_QUESTIONS, ...["재물운", "성공운", "연애운", "결혼운", "건강운", "신년운", ""].flatMap((f) => resultQuestions(f).questions)];
    for (const q of all) expect(SUBJECT_GATE.test(q), q).toBe(false);
  });
  it("우리가 놓은 질문만 받아요", () => {
    expect(isDailyQuestion(DAILY_QUESTIONS[0])).toBe(true);
    expect(isDailyQuestion("아무 말")).toBe(false);
  });
});
