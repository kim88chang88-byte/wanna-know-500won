import type { BookPage, BookSection } from "./types";

/*
 * "비정상 풀이" 판정: AI 가 써야 하는 장인데 아래 중 하나면 이용자에게 표시해요.
 *  - AI 장 풀이를 받지 못해 규칙으로 만든 기본 글이 그대로 나간 경우(호출 실패·시간 초과·한도 초과·검사에서 걸림)
 *  - AI 가 쓴 글이 너무 짧은 경우
 * 처음부터 AI 를 쓰지 않는 풀이(미리보기·이용권이 없을 때의 기본 풀이·잠긴 장)는 비정상이 아니에요.
 */
export const MIN_AI_CHAPTER_CHARS = 400;

const chars = (secs: BookSection[]) => secs.reduce((n, s) => n + (s.body?.length ?? 0), 0);

/** keys 에 든 장 중 비정상인 쪽 번호. replaced = 이번에 AI 가 새로 쓴 쪽 번호 → 새 본문, canWrite = 그 장을 AI 가 쓰는 장인지 */
export function abnormalPageNos(book: BookPage[], keys: string[], replaced: Record<number, BookSection[]>, canWrite: (key: string) => boolean): number[] {
  const out: number[] = [];
  for (const p of book) {
    if (!keys.includes(p.key) || !canWrite(p.key) || p.sections.some((s) => s.locked)) continue;
    const r = replaced[p.no];
    if (!r || chars(r) < MIN_AI_CHAPTER_CHARS) out.push(p.no);
  }
  return out;
}
