import { concernRoom, type ConcernRoomKey } from "@/lib/concernRooms";
import type { Side } from "@/lib/balanceGame";

/*
 * 첫 방문 밸런스게임 3종(인연 A vs B / 10만원 운 설계표 / 직장 A vs B).
 * 방문자마다 게임 1개가 정해져요(같은 사람은 같은 게임). 결과 문구는 재미용이고 운세를 단정하지 않아요.
 * 게임 id 는 투표 집계(balance_votes / balance_alloc)와 측정 이벤트 이름에 그대로 쓰여서, 바꾸면 집계가 새로 시작돼요.
 */

export const GAME_IDS = ["love", "alloc", "job"] as const;
export type GameId = (typeof GAME_IDS)[number];

/** 방문자 ID 로 게임을 하나 정해요. 같은 ID 는 항상 같은 게임이에요. */
export function gameForVisitor(vid: string): GameId {
  let h = 0;
  for (const c of vid) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GAME_IDS[h % GAME_IDS.length];
}

export function isGameId(v: unknown): v is GameId {
  return typeof v === "string" && (GAME_IDS as readonly string[]).includes(v);
}

export interface GameResult {
  title: string;
  line: string;
  img: string;
  /** 상담실로 이어 줄 고민 방. null 이면 방을 정하지 않고 도유상담실 첫 화면으로 보내요 */
  concern: ConcernRoomKey | null;
  /** 미리 채울 질문(우리가 둔 질문만). concern 이 null 이면 null */
  question: string | null;
  /** 500원 뽑기로 이어 줄 카드(MACHINES 의 key) */
  machine: string;
}

export interface AbGame {
  kind: "ab";
  id: "love" | "job";
  title: string;
  hint: string;
  a: string;
  b: string;
  results: Record<Side, GameResult>;
}

const ask = (key: ConcernRoomKey, i: number): string => concernRoom(key).questions[i];

export const AB_GAMES: Record<"love" | "job", AbGame> = {
  love: {
    kind: "ab",
    id: "love",
    title: "둘 중 더 나은 인연은?",
    hint: "정답 없는 재미용 질문이야. 고르면 다른 사람들 선택도 보여 줄게.",
    a: "다정한 사람 · 월급 세후 250만원 고정",
    b: "무뚝뚝한 사람 · 월 세후 1,000만원 수입",
    results: {
      a: { title: "마음파 몽실이 타입", line: "사람의 따뜻함을 먼저 보는 편이야 ❄️", img: "/images/friend-panda.webp", concern: "love", question: ask("love", 1), machine: "machine-love" },
      b: { title: "현실파 보름이 타입", line: "든든한 기반부터 챙기는 편이야 ❄️", img: "/images/friend-rabbit.webp", concern: "love", question: ask("love", 1), machine: "machine-love" },
    },
  },
  job: {
    kind: "ab",
    id: "job",
    title: "둘 중 어떤 직장을 다닐래?",
    hint: "정답 없는 재미용 질문이야. 고르면 다른 사람들 선택도 보여 줄게.",
    a: "월 세후 700만원 · 매일 야근",
    b: "월 세후 200만원 · 매일 칼퇴",
    results: {
      a: { title: "성취파 룡이 타입", line: "보상과 성장을 위해 달리는 편이야 ❄️", img: "/images/friend-dragon.webp", concern: "work", question: ask("work", 2), machine: "machine-success" },
      b: { title: "여유파 도리 타입", line: "내 시간과 균형을 먼저 지키는 편이야 ❄️", img: "/images/friend-dori.webp", concern: "work", question: ask("work", 0), machine: "machine-success" },
    },
  },
};

/* ───────── 10만원 운 설계표 ───────── */

export type LuckKey = "money" | "love" | "success" | "health";

export interface Luck {
  key: LuckKey;
  label: string;
  emoji: string;
  img: string;
  /** 이 운을 가장 많이 쓴 사람의 타입 */
  typeTitle: string;
  machine: string;
  concern: ConcernRoomKey | null;
  question: string | null;
}

export const LUCKS: Luck[] = [
  { key: "money", label: "재물운", emoji: "💰", img: "/images/friend-rabbit.webp", typeTitle: "든든 곳간지기 보름이 타입", machine: "machine-money", concern: "money", question: ask("money", 1) },
  { key: "love", label: "연애운", emoji: "💕", img: "/images/friend-panda.webp", typeTitle: "설렘 수집가 몽실이 타입", machine: "machine-love", concern: "love", question: ask("love", 1) },
  { key: "success", label: "성공운", emoji: "🏆", img: "/images/friend-dragon.webp", typeTitle: "야망 가득 룡이 타입", machine: "machine-success", concern: "work", question: ask("work", 2) },
  { key: "health", label: "건강운", emoji: "🍀", img: "/images/friend-fox.webp", typeTitle: "튼튼 건강지킴이 여우 타입", machine: "machine-health", concern: null, question: null },
];

export const ALLOC_TOTAL = 10;
export const ALLOC_MIN = 1;
export const ALLOC_MAX = 4;
export const ALLOC_AMOUNTS = [1, 2, 3, 4] as const;

/** 가장 적게 쓴 운이 같을 때 먼저 고르는 순서(건강 > 연애 > 재물 > 성공) */
const LEAST_TIE_ORDER: LuckKey[] = ["health", "love", "money", "success"];
/** 가장 많이 쓴 운이 같을 때 먼저 고르는 순서(성공 > 재물 > 연애 > 건강) */
const MOST_TIE_ORDER: LuckKey[] = ["success", "money", "love", "health"];

/** [재물, 연애, 성공, 건강] 순서의 금액. 각 1~4만원, 합계 10만원일 때만 올바른 설계예요. */
export function isValidAlloc(a: unknown): a is [number, number, number, number] {
  return (
    Array.isArray(a) &&
    a.length === LUCKS.length &&
    a.every((n) => Number.isInteger(n) && n >= ALLOC_MIN && n <= ALLOC_MAX) &&
    a.reduce((s: number, n: number) => s + n, 0) === ALLOC_TOTAL
  );
}

function pick(a: number[], order: LuckKey[], better: (x: number, y: number) => boolean): Luck {
  const keys = LUCKS.map((l) => l.key);
  let best: LuckKey = order[0];
  let bestN = a[keys.indexOf(best)];
  for (const k of order) {
    const n = a[keys.indexOf(k)];
    if (better(n, bestN)) {
      best = k;
      bestN = n;
    }
  }
  return LUCKS[keys.indexOf(best)];
}

export const leastLuck = (a: number[]): Luck => pick(a, LEAST_TIE_ORDER, (x, y) => x < y);
export const mostLuck = (a: number[]): Luck => pick(a, MOST_TIE_ORDER, (x, y) => x > y);

export function allocResult(a: number[]): GameResult {
  const most = mostLuck(a);
  const least = leastLuck(a);
  return {
    title: most.typeTitle,
    line: `${most.label}에 가장 많이 걸었고, ${least.label}은 가장 적게 걸었어 ❄️`,
    img: most.img,
    concern: least.concern,
    question: least.question,
    machine: least.machine,
  };
}

export interface AllocAvg {
  n: number;
  /** [재물, 연애, 성공, 건강] 순서의 평균(만원) */
  avg: [number, number, number, number];
}
