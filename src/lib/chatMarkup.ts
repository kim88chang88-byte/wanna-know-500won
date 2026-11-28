/*
 * 도리 답 속 약속된 표시를 다뤄요.
 * - 맨 앞 이모지 하나: 답의 분위기(화면에서 크게 보여 줘요)
 * - [[물]] 처럼 오행 이름: 화면에서 그림 알약으로 바뀌어요
 */

export const ELEMENT_BY_NAME = { 나무: "wood", 불: "fire", 땅: "earth", 쇠: "metal", 물: "water" } as const;
export type MarkElement = (typeof ELEMENT_BY_NAME)[keyof typeof ELEMENT_BY_NAME];

const LEAD = /^(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s+/u;

/** 답의 맨 앞 이모지를 떼어 내요. 없으면 emoji 는 null. */
export function splitMood(text: string): { emoji: string | null; rest: string } {
  const m = LEAD.exec(text);
  if (!m) return { emoji: null, rest: text };
  const rest = text.slice(m[0].length);
  // 본문이 이모지 하나뿐이면 그대로 둬요
  return rest.trim() ? { emoji: m[1], rest } : { emoji: null, rest: text };
}

/** [[물]] 표시를 글/알약 조각으로 나눠요. 타이핑 중 덜 써진 표시("[[물")는 숨겨요. */
export function splitElements(text: string): Array<{ text: string } | { el: MarkElement; name: string }> {
  const t = text.replace(/\[\[[^\]]{0,4}$/, "").replace(/\[$/, "");
  const out: Array<{ text: string } | { el: MarkElement; name: string }> = [];
  let last = 0;
  for (const m of t.matchAll(/\[\[(나무|불|땅|쇠|물)\]\]/g)) {
    if (m.index > last) out.push({ text: t.slice(last, m.index) });
    out.push({ el: ELEMENT_BY_NAME[m[1] as keyof typeof ELEMENT_BY_NAME], name: m[1] });
    last = m.index + m[0].length;
  }
  if (last < t.length) out.push({ text: t.slice(last) });
  return out;
}

/** 복사·요약에 쓰는 평범한 글: [[물]] → 물 */
export function plainAnswer(text: string): string {
  return text.replace(/\[\[(나무|불|땅|쇠|물)\]\]/g, "$1");
}

/** 서버 정리: 알 수 없는 [[…]] 는 안의 글만 남기고, 알약은 한 답에 3개까지만 둬요. */
const HANJA_ALIAS: Record<string, string> = { 목: "나무", 화: "불", 토: "땅", 금: "쇠", 수: "물" };

export function tidyMarkup(text: string): string {
  let n = 0;
  return text.replace(/\[\[([^\]]{1,20})\]\]/g, (_m, raw: string) => {
    // 모델이 [[수]]·[[토]] 처럼 한자 낱말로 쓰면 한글 이름으로 바꿔요(그대로 풀면 "수 기운"이 새어 나가요)
    const inner = HANJA_ALIAS[raw] ?? raw;
    if (inner in ELEMENT_BY_NAME && n < 3) {
      n++;
      return `[[${inner}]]`;
    }
    return inner;
  });
}

/**
 * 도리의 답을 카톡 말풍선처럼 나눠요. 빈 줄로 문단을 나누고, 110자가 넘는 문단은 문장 끝에서 다시 나눠요.
 * **굵게** 표시가 두 조각에 걸치면 다음 조각과 합쳐 표시가 깨지지 않게 해요.
 */
export function chunkAnswer(text: string, max = 110): string[] {
  const out: string[] = [];
  for (const para of text.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean)) {
    if (para.length <= max) {
      out.push(para);
      continue;
    }
    const sents = para.match(/[^\n]*?[.!?。…]+(?:\s+|$)|[^\n]+$/g) ?? [para];
    let cur = "";
    for (const s of sents) {
      if (cur && (cur + s).trim().length > max) {
        out.push(cur.trim());
        cur = s;
      } else cur += s;
    }
    if (cur.trim()) out.push(cur.trim());
  }
  const odd = (s: string) => (s.match(/\*\*/g)?.length ?? 0) % 2 === 1;
  const merged: string[] = [];
  for (const c of out) {
    const last = merged[merged.length - 1];
    if (last !== undefined && odd(last)) merged[merged.length - 1] = `${last} ${c}`;
    else merged.push(c);
  }
  return merged.length ? merged : [text.trim()];
}
