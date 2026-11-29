/** 도리 스티커: 답 끝에 붙는 작은 그림. AI 는 아래 이름 중 하나를 고르고(없으면 none), 그림은 미리 만들어 둔 것만 써요. */
export const STICKERS = [
  { id: "hello", hint: "첫 인사·반가운 인사" },
  { id: "congrats", hint: "좋은 소식·합격·좋은 흐름을 축하할 때" },
  { id: "curious", hint: "되묻거나 근거를 풀어 줄 때" },
  { id: "heart", hint: "연애·설레는 이야기" },
  { id: "fighting", hint: "도전·일·시험을 응원할 때(재물 이야기 포함)" },
  { id: "bokchae", hint: "프리미엄 풀이를 안내하는 답" },
  { id: "pat", hint: "위로·토닥여 줄 때: 속상·답답·막막·걱정·불안·힘들다는 말에는 이게 기본(가장 자주 어울려요)" },
  { id: "thanks", hint: "사용자가 고맙다고 했을 때" },
  { id: "sleep", hint: "사용자가 잠·밤 마무리 이야기를 했거나 푹 자라고 할 때만(고민 공감에는 쓰지 마)" },
  { id: "cry", hint: "이별·서운함·속상함에 같이 아파할 때" },
  { id: "shock", hint: "뜻밖의 일에 놀랄 때" },
  { id: "hmm", hint: "판단 기준을 같이 따져 볼 때" },
  { id: "study", hint: "시험·공부 질문" },
  { id: "drained", hint: "사용자가 직접 지쳤다·번아웃·방전·기운이 없다고 말했을 때만(답답함·속상함·막막함·걱정에는 쓰지 말고 pat)" },
  { id: "unfair", hint: "억울함·화나는 일(직장·관계)" },
  { id: "tea", hint: "정말 지쳤다고 한 사람에게 잠깐 쉬어 가자고 할 때" },
  { id: "money", hint: "돈 걱정·지출이 고민일 때" },
  { id: "nod", hint: "'이렇게 해 봐' 하고 한 가지를 짚어 주는 마무리" },
] as const;

export type StickerId = (typeof STICKERS)[number]["id"];

export const STICKER_IDS: string[] = STICKERS.map((s) => s.id);

/** 모르는 이름이거나 none 이면 null */
export function cleanSticker(v: unknown): StickerId | null {
  return typeof v === "string" && STICKER_IDS.includes(v) ? (v as StickerId) : null;
}

/** 스티커가 들어갈 말풍선 자리: 말풍선 사이에 끼워 넣어 실제 대화처럼 보이게 해요. (0 = 첫 말풍선 바로 뒤) */
const EARLY: string[] = ["hello", "pat", "cry", "shock", "thanks", "congrats", "heart", "unfair", "drained", "curious"];
const MID: string[] = ["hmm", "study", "money", "fighting"];
export function stickerAfter(id: string, bubbles: number): number {
  const last = Math.max(0, bubbles - 1);
  if (EARLY.includes(id)) return Math.min(0, last);
  if (MID.includes(id)) return Math.floor(last / 2);
  return last;
}

const TIRED_SAID = /지쳤|지쳐|지치|번아웃|방전|기운이?\s?없|녹초|탈진|피곤|피로|에너지가?\s?없|힘이?\s?없/;
const SLEEP_SAID = /밤|잠|자려|자야|푹|졸리|불면|새벽/;
const HURT_SAID = /속상|답답|힘들|막막|걱정|불안|우울|외롭|서운|스트레스|괴롭|슬프|포기|접어야|무서|두려|짜증|허탈|좌절/;

/**
 * AI 가 고른 스티커가 사용자의 말과 어긋나면 바로잡아요. (예: "답답하다"고 했는데 '방전…' 스티커)
 * - drained(방전)는 사용자가 지쳤다고 직접 말했을 때만, sleep(자는 도리)은 잠·밤 이야기일 때만 써요.
 * - 어긋나면 속상·답답·막막·걱정 같은 말이 있을 땐 토닥토닥(pat)으로, 아니면 스티커를 빼요.
 */
export function fitSticker(id: StickerId | null | undefined, userText: string): StickerId | null {
  if (!id) return null;
  const t = userText ?? "";
  const ok = id === "drained" ? TIRED_SAID.test(t) : id === "sleep" ? SLEEP_SAID.test(t) : true;
  if (ok) return id;
  return HURT_SAID.test(t) ? "pat" : null;
}

/** 이야기 주제 묶음(키워드). 한 질문에 여러 주제가 섞이면 가장 먼저 걸리는 것 하나만 봐요 */
const TOPICS: Array<[string, RegExp]> = [
  ["love", /연애|애인|남친|여친|남자친구|여자친구|썸|짝사랑|결혼|이별|헤어|재회|소개팅|고백|궁합|전남친|전여친/],
  ["work", /직장|회사|이직|퇴사|취업|면접|상사|동료|승진|커리어|사업|창업|일이|업무|프로젝트|야근/],
  ["money", /돈|재물|재테크|투자|주식|월급|연봉|빚|대출|부자|저축|코인|로또|부동산/],
  ["health", /건강|아프|병원|다이어트|운동|수술|체력|수면|불면|컨디션/],
  ["study", /시험|공부|합격|입시|수능|자격증|학교|대학|성적|유학/],
  ["family", /부모|엄마|아빠|가족|형제|자매|자녀|아이|시댁|친정|친구|인간관계/],
  ["move", /이사|여행|이민|집|해외/],
];

export function topicOf(text: string): string | null {
  for (const [k, re] of TOPICS) if (re.test(text ?? "")) return k;
  return null;
}

/**
 * 스티커를 붙여도 되는지: 같은 이야기가 이어지는 중이면 바로 앞 답에 스티커가 있을 때 건너뛰고(연달아 붙으면 어색),
 * 질문 주제가 완전히 바뀌었으면 앞 답에 스티커가 있었어도 새로 붙일 수 있어요.
 * 주제를 알 수 없는 질문("그럼 어떡해?" 같은 이어 묻기)은 같은 주제로 봐요.
 */
export function stickerAllowed(prevAnswerHadSticker: boolean, prevQuestion: string | null, question: string): boolean {
  if (!prevAnswerHadSticker) return true;
  const now = topicOf(question);
  const before = prevQuestion ? topicOf(prevQuestion) : null;
  return now !== null && before !== null && now !== before;
}
