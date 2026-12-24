import { normalizeTopic, type ReadingTopic } from "@/lib/ai/reading";

/*
 * 상담실로 들어가는 문 앞에 놓는 추천 질문. 누르면 상담실이 열리면서 그 질문이 바로 보내져요.
 * 질문 주제는 화면에서 고른 풀이 종류로만 정하고, 생년월일 같은 입력값은 쓰지 않아요.
 */

/** 오늘의 도리 한마디 아래 */
export const DAILY_QUESTIONS = ["오늘 일이나 공부는 어떻게 풀어 가면 좋아?", "오늘 사람들 사이에서 마음가짐은?", "오늘 기분 좋게 보내는 작은 방법은?"] as const;

const LOVE = ["나는 어떤 사람과 잘 맞아?", "인연을 만나기 좋은 때는 언제야?", "연애할 때 내가 조심할 점은 뭐야?"];

const RESULT: Record<ReadingTopic, { name: string; questions: string[] }> = {
  money: { name: "재물운", questions: ["돈이 새는 곳을 어떻게 막으면 좋아?", "앞으로 돈 흐름에서 조심할 때는 언제야?", "이번 주에 바로 해 볼 일을 알려 줘"] },
  success: { name: "성공운", questions: ["나한테 잘 맞는 일 방식은 뭐야?", "움직이기 좋은 때는 언제야?", "이번 주에 바로 해 볼 일을 알려 줘"] },
  love: { name: "연애운", questions: LOVE },
  marriage: { name: "연애·결혼운", questions: LOVE },
  health: { name: "건강운", questions: ["요즘 생활에서 뭐부터 바꾸면 좋아?", "쉬어 가면 좋은 때는 언제야?", "마음이 지칠 때 어떻게 풀면 좋아?"] },
  study: { name: "신년운", questions: ["2027년에 조심할 달은 언제야?", "2027년에 가장 힘을 줄 일은 뭐야?", "새해 첫 달을 어떻게 시작하면 좋아?"] },
  general: { name: "풀이", questions: ["이 풀이에서 가장 중요한 한 가지는 뭐야?", "내 장점을 더 살리는 방법이 궁금해", "이번 주에 바로 해 볼 일을 알려 줘"] },
};

/** 풀이 끝에 놓는 추천 질문 3개와, 제목에 넣을 주제 이름 */
export function resultQuestions(fortune: string): { name: string; questions: string[] } {
  // "성공·재물운" 카드는 성공운이에요 (상담실 방 이름과 같게)
  if (/성공/.test(fortune)) return RESULT.success;
  if (/신년운/.test(fortune)) return RESULT.study;
  return RESULT[normalizeTopic(fortune)];
}

/** 로그인하고 돌아온 뒤 이어서 보낼 수 있는 질문인지 (우리가 놓은 질문만 받아요) */
export function isDailyQuestion(v: unknown): v is string {
  return typeof v === "string" && (DAILY_QUESTIONS as readonly string[]).includes(v);
}
