/** 상담실 말풍선의 사주 용어 → 한두 줄 뜻풀이 사전 (AI가 지어내지 않는 고정 풀이, 비용 0원) */
export const TERM_GLOSS: Record<string, string> = {
  비견: "나와 같은 편 기운. 자립심과 고집이 되고, 나눠야 할 때 경쟁도 돼.",
  겁재: "내 몫을 나누거나 겨루는 기운. 경쟁심과 추진력이 되지만 욕심·조급함도 돼.",
  식신: "여유롭게 표현하고 즐기는 기운. 먹고 만들고 말하는 재주와 느긋함.",
  상관: "틀을 깨고 튀어나오는 표현. 재능과 말솜씨, 대신 부딪히기도 쉬워.",
  편재: "움직이며 들어오는 돈·기회. 사람을 만나고 굴리는 쪽의 재물이야.",
  정재: "꾸준하고 안정적인 돈. 월급처럼 차곡차곡 쌓이는 쪽이야.",
  편관: "밀어붙이는 압박·도전. 긴장되지만 버티면 힘이 되는 기운.",
  정관: "규칙과 책임을 지키려는 힘. 성실함과 신뢰, 대신 스스로를 조이기 쉬워.",
  편인: "남다른 생각·직감. 독특한 관점이 생기지만 생각이 많아지기 쉬워.",
  정인: "배움과 보살핌. 도움을 받고 마음이 안정되는 기운이야.",
  충: "두 글자가 서로 세게 부딪히는 관계. 변화나 흔들림이 생기기 쉬운 자리야.",
  합: "두 글자가 서로 끌려서 묶이는 관계. 가까워지거나 얽매이기도 해.",
  월지: "태어난 달의 땅(지지). 나를 둘러싼 환경과 사회적 자리를 보는 칸이야.",
  일지: "태어난 날의 땅(지지). 가까운 사람과 속마음을 보는 칸이야.",
  일간: "태어난 날의 하늘 글자. '나 자신'을 가리키는 중심이야.",
  월간: "태어난 달의 하늘 글자. 겉으로 드러나는 사회적 모습을 보는 칸이야.",
  대운: "10년 단위로 바뀌는 큰 흐름. 인생의 계절이 바뀌는 시기라고 보면 돼.",
  월운: "그 달에 들어오는 기운. 한 달 단위의 분위기를 보는 흐름이야.",
};

const WORDS = Object.keys(TERM_GLOSS).filter((k) => k.length >= 2);

/** 일상어와 겹치는 말(상관없다·충분히·합격 등)은 걸러서 용어로 쓰인 자리만 찾는다 */
export const TERM_RE = new RegExp(
  [
    `(?<![가-힣])(${WORDS.filter((w) => w !== "상관").join("|")})`,
    `(?<![가-힣])(상관)(?!\\s?(?:없|있|이\\s?없|이\\s?있|도\\s?없|도\\s?있|안|관계))`,
    `(?<![가-힣])(충|합)(?=[이을은는과도에]\\s|[이을은는과도에]$|[^가-힣])`,
  ]
    .join("|"),
  "g",
);

export type TermPart = { text: string } | { term: string };

/** 한 덩어리 글에서 용어를 찾아 쪼갠다. 같은 용어는 처음 한 번만 표시(점선이 너무 많아지지 않게) */
export function splitTerms(text: string): TermPart[] {
  const out: TermPart[] = [];
  const seen = new Set<string>();
  let last = 0;
  for (const m of text.matchAll(TERM_RE)) {
    const term = m[1] ?? m[2] ?? m[3];
    if (!term || seen.has(term) || !(term in TERM_GLOSS)) continue;
    if (m.index === undefined) continue;
    seen.add(term);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ term });
    last = m.index + term.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.length ? out : [{ text }];
}
