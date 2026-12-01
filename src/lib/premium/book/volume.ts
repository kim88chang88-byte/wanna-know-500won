import type { BookPage } from "../types";

/*
 * 책 분량 세기. 미리보기에서 가려진 쪽도 서버가 같은 길이의 글자로 내려보내므로,
 * 화면에 실제로 있는 글을 세면 "전체 책이 얼마나 되는지"를 지어내지 않고 보여 줄 수 있어요.
 * (AI 가 덧붙이는 문장은 미리보기에 없어서 세지 않아요. 그래서 화면에는 "이상"이라고 적어요.)
 */

/** 한국어 평균 읽기 속도(분당 글자 수). 읽는 시간은 어림값이라 "약"으로 보여 줘요. */
export const CHARS_PER_MINUTE = 500;

const bare = (s: string) => s.replace(/\s/g, "").length;

/** 한 쪽의 읽는 글 글자 수(공백 제외): 한 줄 소개 + 풀이 문단 + 쉬운 설명 */
export function pageChars(p: BookPage): number {
  let n = bare(p.lead ?? "");
  for (const s of p.sections) n += bare(s.heading) + bare(s.body);
  if (p.explainer) n += bare(p.explainer.body);
  return n;
}

export interface BookVolume {
  pages: number;
  chars: number;
  minutes: number;
  figures: number;
}

export function bookVolume(pages: BookPage[]): BookVolume {
  const chars = pages.reduce((a, p) => a + pageChars(p), 0);
  const figures = pages.reduce((a, p) => a + p.tables.length + (p.chart ? 1 : 0) + (p.wealth ? 1 : 0), 0);
  return { pages: pages.length, chars, minutes: Math.max(1, Math.round(chars / CHARS_PER_MINUTE)), figures };
}

/** 12,345 → "약 1.2만 자", 8,400 → "약 8,400자" */
export function charsLabel(n: number): string {
  if (n >= 10000) return `약 ${(Math.floor(n / 1000) / 10).toFixed(1)}만 자`;
  return `약 ${(Math.round(n / 100) * 100).toLocaleString("ko-KR")}자`;
}

export function minutesLabel(chars: number): string {
  return `약 ${Math.max(1, Math.round(chars / CHARS_PER_MINUTE))}분`;
}
