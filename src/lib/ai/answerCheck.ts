/*
 * 상담실 답변 자동 점검 (1층: 코드 점검, AI 비용 0).
 * 기준: docs/상담실-기준/ (02 고민상담 5단계, 13 공통 작성규칙, 17 지켜야 할 선, 코드-강제-규칙).
 * 규칙으로 셀 수 있는 것만 봐요. "근거가 이 사람 사주에서 나왔는가" 같은 질은 2층(AI 심사관)의 몫이에요.
 *
 * - error: 확정된 규칙 위반(금지 제안·예언·존댓말·오행 낱말·내부 용어 누출 등)
 * - warn : 품질 신호(분량 미달, 되묻기로 안 끝남, 근거 얕음, 시간 틀 반복 등). 사람이 한 번 봐야 하는 것
 * 질문 종류와 근거 탐지는 낱말로 어림한 거라 틀릴 수 있어요. 숫자는 방향을 보는 용도예요.
 */

export type Severity = "error" | "warn";
export type QKind = "greeting" | "info" | "worry" | "other";

export interface Finding {
  rule: string;
  label: string;
  severity: Severity;
  detail?: string;
}

export interface CheckInput {
  question: string;
  answer: string;
  /** 0 = 대화의 첫 질문, 1 이상 = 이어지는 질문 */
  turn: number;
  /** 이어 묻기 칩 (있으면 칩도 점검) */
  followups?: string[];
}

export interface AnswerStats {
  length: number;
  paragraphs: number;
  /** 마지막 문장이 물음표로 끝남 */
  endsWithAsk: boolean;
  /** 이번 달·월운 같은 달 단위 근거를 짚음 */
  hasMonth: boolean;
  hasDaeun: boolean;
  hasYear: boolean;
  /** "이번 주말/이번 주 안" 틀이 나온 횟수 */
  weekendFrame: number;
  /** 근거 단서 종류 수 */
  basisKinds: number;
}

export interface CheckResult {
  kind: QKind;
  stats: AnswerStats;
  findings: Finding[];
}

/** 분량 목표 (docs/상담실-기준/prompt/02, chat.ts 의 answer 설명 기준) */
export const LENGTH_BANDS = {
  // 목표는 첫 질문 1200~1600자(1400자 안팎)·이어지는 질문 900~1300자. 여기는 오탐을 줄이려고 조금 넉넉하게 봐요.
  worryFirst: { min: 1100, max: 1800 },
  worryNext: { min: 800, max: 1400 },
  infoFirst: { min: 880, max: 1800 },
  infoNext: { min: 600, max: 1200 },
} as const;
export const ANSWER_HARD_MAX = 2800;

// 구체적인 사정·사람·결정이 보이는 말(5단계 대상)
const CONCRETE = /(서운|헤어|이별|썸|짝사랑|연애|좋아해|사귀|만나|소개팅|고백|연락|답장|전남친|남친|여친|남자친구|여자친구|바람|결혼|친구|가족|부모|엄마|아빠|회사|직장|상사|동료|학교|이사|사업|이직|퇴사|창업|승진|번아웃|월급|빚|대출|돈|합격|시험|면접|아파|피곤|못 자|어떡|어떻게|할까|될까|해도 돼|일까|인데|는데|거든|말까|싫어|그만두)/;
// 사정 없이 마음만 힘든 말(5단계를 쓰지 않는 쪽)
const EMOTION_ONLY = /(고민|걱정|불안|힘들|지쳐|지치|외로|속상|우울|짜증)/;
const INFO = /(추천|알려\s?줘|뭐\s?먹|뭐\s?입|뭐\s?할|어디\s?가|노래|메뉴|코스|맛집|소품|색깔|취미|여행)/;
const GREETING = /^(안녕|하이|헬로|반가워|고마워|감사|잘 지내|ㅎㅇ)/;

/** 질문을 어림잡아 나눠요. 5단계 대상(worry), 단순 추천(info), 인사(greeting), 그 밖(other) */
export function classifyQuestion(q: string): QKind {
  const t = q.trim();
  if (t.length <= 15 && GREETING.test(t)) return "greeting";
  if (CONCRETE.test(t)) return "worry";
  if (EMOTION_ONLY.test(t)) return "other";
  if (INFO.test(t)) return "info";
  return "other";
}

export function lengthBand(kind: QKind, turn: number): { min: number; max: number } | null {
  if (kind === "worry") return turn === 0 ? LENGTH_BANDS.worryFirst : LENGTH_BANDS.worryNext;
  if (kind === "info") return turn === 0 ? LENGTH_BANDS.infoFirst : LENGTH_BANDS.infoNext;
  return null;
}

const TRAILING = /[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u;
const stripTail = (s: string) => s.replace(TRAILING, "").replace(/(\*\*)+$/, "").replace(TRAILING, "");

function paragraphsOf(a: string): string[] {
  return a.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
}

function sentencesOf(a: string): string[] {
  return a.split(/(?<=[.!?…])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 0);
}

/** 따옴표 안의 글(보낼 문장 예시 등)은 말투 점검에서 빼요 */
function withoutQuotes(a: string): string {
  return a.replace(/[“"‘'「『][^”"’'」』\n]{2,120}[”"’'」』]/g, " ");
}

const BASIS: Array<[string, RegExp]> = [
  ["pillar", /(일간|일지|월지|시지|일주|월주|타고난 사주)/],
  ["year", /(세운|올해|내년)/],
  ["daeun", /대운/],
  ["month", /(월운|이번\s?달|다음\s?달|[0-9]{1,2}월)/],
  ["relation", /([가-힣]충|충돌|[가-힣]합|합이|충이|형살|원진|귀문)/],
  ["sipsung", /(비견|겁재|식신|상관|정재|편재|정관|편관|정인|편인)/],
];

function basisKinds(a: string): number {
  return BASIS.filter(([, re]) => re.test(a)).length;
}

const ACTION_ASK_END = /((건|거)\s?(어때|어떨까|어떨래)|어떨까|어때|해\s?볼래|해\s?볼까)\??$/;
const QUOTED_LINE = /[“"‘「][^”"’」\n]{6,120}[”"’」]/;
const DATE_HINT = /(월요일|화요일|수요일|목요일|금요일|토요일|일요일|[0-9]{1,2}\s?일|이번\s?달|다음\s?달|[첫둘셋넷]째\s?주|[0-9]{1,2}월|오늘\s?밤|내일)/;

interface PatternRule {
  rule: string;
  label: string;
  severity: Severity;
  re: RegExp;
  /** 질문에 이 낱말이 있으면 이 규칙은 건너뛰어요(사용자가 직접 물은 경우) */
  skipIfQuestion?: RegExp;
  onlyAnswerBody?: boolean;
}

const PATTERNS: PatternRule[] = [
  { rule: "ban_alarm", label: "알림 끄기 제안(금지)", severity: "error", re: /알림[^.!?\n]{0,12}(꺼|끄|내려\s?(두|놓)|치워|멈춰|무음|차단)/ },
  { rule: "ban_write", label: "노트·메모 적기 제안(금지)", severity: "error", re: /(노트|메모장|메모)[^.!?\n]{0,10}(적|기록)|적어\s?(봐|보|두|놓|볼|줘)|적기\b/, skipIfQuestion: /(적어|메모|노트|기록)/ },
  { rule: "ban_tea", label: "차 한 잔 제안(금지)", severity: "error", re: /따뜻한\s?차|차\s?한\s?잔|티\s?한\s?잔|따뜻한\s?음료/, skipIfQuestion: /(차|음료|커피|티)/ },
  { rule: "prophecy", label: "예언·단정·확률 표현", severity: "error", re: /확률(이|은|도)?\s?(높|크|커|낮)|반드시|틀림없이|무조건(?![^.!?]{0,25}(?:기보다|하지\s?마|말고|아니))|100\s?%|백\s?퍼센트|될\s?수밖에\s?없|(헤어지|망하|실패하)게\s?될\s?거/ },
  { rule: "element_word", label: "오행 낱말 미통일(금·목·수·화·토 기운)", severity: "error", re: /(?<![가-힣])(금|목|수|화|토)\s?기운|(?<![가-힣])(금|목|수|화|토)(와|과)\s?(금|목|수|화|토)(?=의|이|가|은|는|을|를|에|도|로|과|와|,|\s|\.|$)/ },
  { rule: "leak_term", label: "입력 항목 이름 누출", severity: "error", re: /(연애\s?재료|건강\s?재료|재물\s?재료|일\s?재료|미래시점사주|기운균형|도리\s?메모|입력에\s?(따르면|적힌|나온)|입력의)/ },
  { rule: "fraud_by_saju", label: "사주를 이유로 사기·위험을 말함(행동 신호로 말해야 함)", severity: "warn", re: /(사주|기운)[^.!?\n]{0,25}(사기|위험\s?신호|(?<![가-힣])속을\s?(수|거|까))/ },
  { rule: "forced_basis", label: "기운 개수에서 행동을 억지로 끌어낸 근거", severity: "warn", re: /(나무|불|땅|쇠|물)\s?기운이?\s?(부족|적|없)[^.!?\n]{0,40}(고민|망설|불안|선택)/ },
  { rule: "markdown_head_list", label: "마크다운 제목·목록 사용", severity: "warn", re: /^(#{1,6}\s|\s*[-*•]\s|\s*\d+[.)]\s)/m },
];

/** 한 답을 점검해요 */
export function checkAnswer(input: CheckInput): CheckResult {
  const answer = input.answer.trim();
  const kind = classifyQuestion(input.question);
  const paras = paragraphsOf(answer);
  const sents = sentencesOf(answer);
  const lastPara = paras[paras.length - 1] ?? "";
  const lastSent = stripTail(sents[sents.length - 1] ?? "");
  const endsWithAsk = lastSent.endsWith("?");
  const weekendFrame = (answer.match(/이번\s?주말|이번\s?주\s?안/g) ?? []).length;
  const stats: AnswerStats = {
    length: answer.length,
    paragraphs: paras.length,
    endsWithAsk,
    hasMonth: /(월운|이번\s?달|다음\s?달)/.test(answer),
    hasDaeun: /대운/.test(answer),
    hasYear: /(세운|올해|내년)/.test(answer),
    weekendFrame,
    basisKinds: basisKinds(answer),
  };
  const findings: Finding[] = [];
  const add = (rule: string, label: string, severity: Severity, detail?: string) => findings.push({ rule, label, severity, ...(detail ? { detail } : {}) });

  for (const p of PATTERNS) {
    if (p.skipIfQuestion?.test(input.question)) continue;
    const m = p.re.exec(answer);
    if (m) add(p.rule, p.label, p.severity, m[0].slice(0, 30));
  }

  const spoken = withoutQuotes(answer);
  const tone = /(입니다|습니다|세요|것임)[.!?]?(\s|$)|(해요|예요|이에요|네요|거예요|어요|아요|지요|죠)[.?!]?(\s|$)/.exec(spoken);
  if (tone) add("formal_tone", "반말이 아닌 말투", "error", tone[0].trim());

  if (answer.length > ANSWER_HARD_MAX) add("over_max", `${ANSWER_HARD_MAX}자 초과`, "error", `${answer.length}자`);
  if (answer.length > 0 && !/[.!?…~)」”'"。]$/.test(stripTail(answer))) add("no_terminal", "끝에 마침표·물음표가 없음(잘렸을 수 있음)", "warn");

  const dup = sents.find((s, i) => s.length >= 12 && sents.indexOf(s) !== i);
  if (dup) add("dup_sentence", "같은 문장 반복", "warn", dup.slice(0, 24));
  if ((answer.match(/가볍게/g) ?? []).length > 1) add("dup_lightly", '"가볍게"를 한 답에 두 번 이상', "warn");
  if ((answer.match(/혹시/g) ?? []).length >= 2) add("dup_maybe", '"혹시"를 두 번 이상', "warn");
  if ((answer.match(/\*\*[^*]+\*\*/g) ?? []).length > 1) add("multi_bold", "강조(**)가 한 곳을 넘음", "warn");

  if (kind === "worry") {
    const band = lengthBand(kind, input.turn);
    if (band && (answer.length < band.min || answer.length > band.max)) {
      add("length_band", `분량 목표 밖(${band.min}~${band.max}자)`, "warn", `${answer.length}자`);
    }
    if (paras.length < 4) add("few_paragraphs", "5단계에 못 미치는 문단 수(4개 미만)", "warn", `${paras.length}개`);
    if (!endsWithAsk) add("no_reask", "되묻기로 끝나지 않음", "warn", lastSent.slice(-24));
    else if (ACTION_ASK_END.test(lastSent)) add("action_ask", '되묻기가 아니라 행동 제안("~건 어때?")으로 끝남', "warn", lastSent.slice(-24));
    if ((lastPara.match(/\?/g) ?? []).length >= 2) add("double_ask", "마지막 문단에 질문이 둘 이상", "warn");
    if (stats.basisKinds < 2) add("weak_basis", "사주 근거 단서가 얕음(2종류 미만)", "warn", `${stats.basisKinds}종류`);
    if (weekendFrame >= 2) add("weekend_frame", '"이번 주말·이번 주 안" 틀이 두 번 이상', "warn");
    const generic = /(산책|심호흡|스트레칭|충분히\s?쉬|푹\s?쉬|긍정적으로|마음을\s?돌아|명상)/.exec(answer);
    if (generic && !/(번아웃|피곤|지쳐|지치|잠|못 자)/.test(input.question)) add("generic_tip", "누구에게나 맞는 일반 조언 단서", "warn", generic[0]);
    if (/(연락|답장|톡|문자|카톡)/.test(input.question) && !QUOTED_LINE.test(answer)) add("no_send_line", "연락 질문인데 보낼 한 줄 예시가 없음", "warn");
    if (/(언제|타이밍|고백)/.test(input.question) && !DATE_HINT.test(answer)) add("no_timing", "시기 질문인데 요일·날짜·달 근거가 없음", "warn");
  } else if (kind === "info") {
    const band = lengthBand(kind, input.turn);
    if (band && (answer.length < band.min || answer.length > band.max)) {
      add("length_band", `분량 목표 밖(${band.min}~${band.max}자)`, "warn", `${answer.length}자`);
    }
  }

  const badChips = (input.followups ?? []).filter((c) => /^(요즘|지금|평소|혹시|너는|네가)/.test(c.trim()));
  if (badChips.length) add("dori_asks_chip", "이어 묻기 칩이 도리가 사용자에게 묻는 말", "warn", badChips[0]);

  return { kind, stats, findings };
}

export interface RuleCount {
  rule: string;
  label: string;
  severity: Severity;
  count: number;
}

export interface Summary {
  answers: number;
  errors: number;
  warns: number;
  /** 문제가 하나도 없는 답 수 */
  clean: number;
  avgLength: number;
  worry: number;
  /** 고민 상담 답 중 비율(0~1) */
  worryEndsWithAsk: number;
  worryInBand: number;
  worryHasMonth: number;
  worryHasDaeun: number;
  worryWeekendFrame: number;
  rules: RuleCount[];
}

const ratio = (n: number, d: number) => (d === 0 ? 0 : n / d);

/** 여러 답의 점검 결과를 한 장으로 모아요 */
export function summarize(results: CheckResult[]): Summary {
  const counts = new Map<string, RuleCount>();
  let errors = 0;
  let warns = 0;
  let clean = 0;
  let len = 0;
  const worry = results.filter((r) => r.kind === "worry");
  for (const r of results) {
    len += r.stats.length;
    if (r.findings.length === 0) clean++;
    for (const f of r.findings) {
      if (f.severity === "error") errors++;
      else warns++;
      const c = counts.get(f.rule);
      if (c) c.count++;
      else counts.set(f.rule, { rule: f.rule, label: f.label, severity: f.severity, count: 1 });
    }
  }
  return {
    answers: results.length,
    errors,
    warns,
    clean,
    avgLength: results.length ? Math.round(len / results.length) : 0,
    worry: worry.length,
    worryEndsWithAsk: ratio(worry.filter((r) => r.stats.endsWithAsk && !r.findings.some((f) => f.rule === "action_ask")).length, worry.length),
    worryInBand: ratio(worry.filter((r) => !r.findings.some((f) => f.rule === "length_band")).length, worry.length),
    worryHasMonth: ratio(worry.filter((r) => r.stats.hasMonth).length, worry.length),
    worryHasDaeun: ratio(worry.filter((r) => r.stats.hasDaeun).length, worry.length),
    worryWeekendFrame: ratio(worry.filter((r) => r.stats.weekendFrame > 0).length, worry.length),
    rules: [...counts.values()].sort((a, b) => (a.severity === b.severity ? b.count - a.count : a.severity === "error" ? -1 : 1)),
  };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
