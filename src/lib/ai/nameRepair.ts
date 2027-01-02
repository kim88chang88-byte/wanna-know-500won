import { isRelationLabel, relationPossessive, relationSubject } from "@/lib/relationWords";

/**
 * AI 가 이름을 한두 글자 잘못 쓰는 일이 있어요(예: 장은혁 → 장능혁, 장이름님, 상은혁님).
 * 이름이 한글 세 글자일 때, "세 글자 + 님" 중 이름과 한 글자만 다르거나 "성+이름님"(자리표시를 그대로 쓴 것)인 말을
 * 실제 이름으로 되돌려요. 다른 단어를 건드리지 않도록 이 두 가지 경우만 고쳐요.
 */
const HANGUL3 = /^[가-힣]{3}$/;

function hamming(a: string, b: string): number {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

/**
 * 받침으로 끝나는 이름 뒤의 "의"는 "이의"로: "재홍의 사주" → "재홍이의 사주". (AI 가 놓친 곳을 고쳐요)
 * 이름 뒤에 바로 한글이 붙은 말("재홍의미")은 건드리지 않아요. 이미 "재홍이의"면 그대로예요.
 */
export function fixPossessive(text: string, name: string | null | undefined): string {
  const n = (name ?? "").trim();
  if (isRelationLabel(n)) return text; // 관계 말에는 "이의" 를 붙이지 않아요
  const g = givenName(n);
  const forms = [...new Set([n, g].filter((x) => x.length >= 2 && hasBatchim(x)))];
  if (forms.length === 0) return text;
  const alt = forms.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|");
  return text.replace(new RegExp(`(?<![가-힣])(${alt})의(?![가-힣])`, "g"), "$1이의");
}

export function repairName(text: string, name: string | null | undefined): string {
  text = fixPossessive(text, name);
  const n = (name ?? "").trim();
  if (!HANGUL3.test(n)) return text;
  return text.replace(/(?<![가-힣])([가-힣]{3})님/g, (whole, token: string) => {
    if (token === n) return whole;
    if (hamming(token, n) <= 1) return `${n}님`; // 한 글자 오타
    if (token[0] === n[0] && token.slice(1) === "이름") return `${n}님`; // "성+이름" 자리표시
    return whole;
  });
}

/** 반말로 부를 이름: 성을 떼고(한글 3~4자) 받침에 따라 아/야. */
export function givenName(name: string): string {
  const n = name.trim();
  return /^[가-힣]{3,4}$/.test(n) ? n.slice(n.length - 2) : n;
}
export function hasBatchim(word: string): boolean {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
}
export function callName(name: string): string {
  if (isRelationLabel(name)) return ""; // 관계 말은 이름이 아니라서 부르지 않아요
  const g = givenName(name);
  return g + (hasBatchim(g) ? "아" : "야");
}
/** "재홍이의" / "지수의". 글 속에서 "○○의 사주"처럼 쓸 때 */
export function possessiveName(name: string): string {
  if (isRelationLabel(name)) return relationPossessive(name);
  const g = givenName(name);
  return g + (hasBatchim(g) ? "이의" : "의");
}
export function subjName(name: string): string {
  if (isRelationLabel(name)) return relationSubject(name);
  const g = givenName(name);
  return g + (hasBatchim(g) ? "이는" : "는");
}

/**
 * 프롬프트 예시에 쓴 이름("은혁")을 AI 가 다른 사람의 글에 그대로 옮겨 쓰는 일을 막아요.
 * 그 사람의 이름·상대 이름·고민 글(allowed)에 "은혁"이 들어 있으면 정말 그 이름일 수 있으니 건드리지 않아요.
 * 부르는 말("은혁아,")은 지우고, 주어("은혁이는")는 "너는"으로, 나머지는 "너"로 바꿔요.
 */
const EXAMPLE_NAME = "은혁";
export function scrubExampleName(text: string, ...allowed: Array<string | null | undefined>): string {
  if (!text.includes(EXAMPLE_NAME)) return text;
  if (allowed.some((a) => (a ?? "").includes(EXAMPLE_NAME))) return text;
  return text
    .replace(/(?<![가-힣])은혁[아야][,，!]?\s*/g, "")
    .replace(/(?<![가-힣])은혁(이는|은)/g, "너는")
    .replace(/(?<![가-힣])은혁(이가|이도|이만)/g, (_m, p: string) => `네${p === "이가" ? "가" : p === "이도" ? "도" : "만"}`)
    .replace(/(?<![가-힣])은혁이의/g, "너의")
    .replace(/(?<![가-힣])은혁(님|이)?(?![가-힣])/g, "너");
}

/** 객체·배열 안의 모든 글에 scrubExampleName 을 적용해요. (값이 글·배열·일반 객체일 때만. 그 밖의 값은 그대로) */
export function scrubDeep<T>(value: T, ...allowed: Array<string | null | undefined>): T {
  if (typeof value === "string") return scrubExampleName(value, ...allowed) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, ...allowed)) as unknown as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, scrubDeep(v, ...allowed)])) as T;
  }
  return value;
}

/** 이름처럼 보이지 않는 말(대명사·부사·형용사 어간 등): "이거야,", "괜찮아," 같은 문장 첫머리를 호명으로 오해하지 않게 */
const NOT_A_NAME = /^(이거|그거|저거|여기|거기|저기|이게|그게|저게|아니|그래|괜찮|좋|맞|알|같|많|정말|진짜|사실|역시|물론|그럼|오늘|지금|이제|우리|너|나|내|네|누구|뭐|왜|어디|언제|그렇|이렇|저렇|어때|그랬|이랬|있|없|싫|고마|미안|잘|다행|당연|확실|분명)/;

/**
 * 답 맨 앞 호명("창민아,")이 그 사람의 이름이 아니면 바로잡아요.
 * - 이름을 알면(name) 올바른 호명("재홍아")으로 바꾸고, 모르면 호명만 지워요.
 * - 사용자가 직접 쓴 말(대화 기록)에 나온 이름이면 진짜일 수 있으니 건드리지 않아요.
 * - "이거야,", "괜찮아," 같은 평범한 말은 건드리지 않아요.
 * 첫머리의 이모지·기호는 그대로 둬요.
 */
export function fixWrongVocative(text: string, name: string | null | undefined, seen: Array<string | null | undefined> = []): string {
  const m = /^((?:[^\s\p{L}\p{N}]+\s*)?)([가-힣]{2,3})([아야])([,，])\s*/u.exec(text);
  if (!m) return text;
  const [whole, lead, token] = m;
  if (NOT_A_NAME.test(token)) return text;
  const n = (name ?? "").trim();
  const given = n && !isRelationLabel(n) ? givenName(n) : "";
  if (given && (token === given || token === n || given.endsWith(token) || token.endsWith(given))) return text;
  if (seen.some((s) => (s ?? "").includes(token))) return text;
  const rest = text.slice(whole.length);
  return given ? `${lead}${callName(n)}, ${rest}` : `${lead}${rest}`;
}

/**
 * "사주를 보면" 처럼 누구의 사주인지 빠진 말에 주인을 붙여요: "너의 사주를 보면" / (다른 사람 풀이) "재홍이의 사주를 보면".
 * 이미 주인이 있는 말("네 사주를 보면", "내 사주", "재홍이의 사주를 보면", "이 사주를 보면")과, 사주를 일반적으로 설명하는 말("사주에서 쇠 기운은")은 건드리지 않아요.
 * owner 가 없으면(궁합 등 두 사람의 사주가 섞인 답) 그대로 둬요.
 */
export function ownSaju(text: string, owner: string | null | undefined): string {
  if (!owner) return text;
  return text.replace(/(?<![가-힣])사주(를\s?보면|를\s?살펴보면|로\s?보면|상(?:으로는|으로|에서는)?(?![가-힣]))/g, (m: string, _tail: string, offset: number) => {
    // 문장·절의 맨 앞(또는 "특히/그런데" 같은 이음말 뒤)일 때만 붙여요. "그 사람 사주를 보면"처럼 앞말이 주인일 수 있으면 건드리지 않아요.
    const before = text.slice(Math.max(0, offset - 12), offset);
    if (/(?:^|[.!?。,，…\n]|[^\s\p{L}\p{N}]|(?:특히|그런데|그리고|하지만|먼저|다만|또|그래서|사실|아마|오히려|지금)\s)\s*$/u.test(before) && !/(?:네|내|너의|이|그|저|우리|두)\s$/.test(before)) return `${owner} ${m}`;
    return m;
  });
}
