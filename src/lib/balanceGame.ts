import { concernRoom, type ConcernRoomKey } from "@/lib/concernRooms";

/*
 * 첫 방문 밸런스게임: 질문 3개 세트를 고르고, 마지막에 뽑기·상담실로 이어 줘요.
 * 질문 세트는 이 파일의 BALANCE_SETS 에만 있어요. 새 세트를 맨 뒤에 추가하면 주 단위로 돌아가며 보여 줘요.
 * (세트 id 가 바뀌면 투표 집계도 새로 시작해요. 같은 id 의 문구를 고치면 집계가 섞이니 새 id 로 추가하세요.)
 * 결과 문구는 재미용이에요. 운세를 단정하지 않고 "진짜 내 사주와 비교해 봐"로 이어 줘요.
 */

export type Side = "a" | "b";
/** real = 현실·재물 쪽, heart = 마음·사람 쪽 */
export type Tag = "real" | "heart";

export interface BalanceOption {
  text: string;
  tag: Tag;
}
export interface BalanceQuestion {
  title: string;
  hint: string;
  a: BalanceOption;
  b: BalanceOption;
}
export interface BalanceSet {
  /** 영문 소문자·숫자 12자 이내. 투표 집계의 이름표예요 */
  id: string;
  questions: [BalanceQuestion, BalanceQuestion, BalanceQuestion];
}

export const BALANCE_SETS: BalanceSet[] = [
  {
    id: "w1",
    questions: [
      {
        title: "둘 중 하나만 고른다면?",
        hint: "정답 없는 재미용 질문이야. 고르면 다른 사람들 선택도 보여 줄게.",
        a: { text: "빚 50억 있는 존잘남과 결혼하기", tag: "heart" },
        b: { text: "재산 50억 있는 존못남과 결혼하기", tag: "real" },
      },
      {
        title: "이럴 땐 어떻게 할래?",
        hint: "상상해서 골라 봐.",
        a: { text: "로또 1등 당첨, 평생 아무한테도 비밀", tag: "real" },
        b: { text: "10억 받고 내 모든 비밀이 공개되기", tag: "heart" },
      },
      {
        title: "만약 2027년이 이렇다면?",
        hint: "실제 운세가 아니라 상상으로 골라 봐.",
        a: { text: "재물운 대박, 연애운 바닥", tag: "real" },
        b: { text: "연애운 대박, 재물운 바닥", tag: "heart" },
      },
    ],
  },
];

export const MIN_VOTES_TO_SHOW = 30;

/** 오늘(주 단위)의 질문 세트. 세트가 하나면 항상 그 세트예요. */
export function activeSet(now: Date = new Date()): BalanceSet {
  const week = Math.floor(now.getTime() / (7 * 24 * 3600 * 1000));
  return BALANCE_SETS[week % BALANCE_SETS.length];
}

export function findSet(id: unknown): BalanceSet | null {
  return typeof id === "string" ? (BALANCE_SETS.find((s) => s.id === id) ?? null) : null;
}

export const isSide = (v: unknown): v is Side => v === "a" || v === "b";

export interface Counts {
  a: number;
  b: number;
}

/** 투표가 충분히 모였을 때만 비율을 줘요. 모자라면 null(= "비율 모으는 중"). 시드값은 쓰지 않아요. */
export function percentOf(counts: Counts | null | undefined, side: Side): number | null {
  if (!counts) return null;
  const total = counts.a + counts.b;
  if (!Number.isFinite(total) || total < MIN_VOTES_TO_SHOW) return null;
  return Math.round((counts[side] / total) * 100);
}

export interface BalanceResult {
  tag: Tag;
  title: string;
  line: string;
  img: string;
  /** 마지막 질문의 선택을 이어 갈 고민 방과 미리 채울 질문 */
  concern: ConcernRoomKey;
  question: string;
  /** 500원 뽑기로 이어 줄 카드(MACHINES 의 key) */
  machine: string;
}

/** 세 번의 선택으로 타입을 정해요. real 이 2개 이상이면 현실파, 아니면 마음파. */
export function resultFor(set: BalanceSet, picks: Side[]): BalanceResult {
  const tags = picks.map((p, i) => set.questions[i][p].tag);
  const real = tags.filter((t) => t === "real").length >= 2;
  // 상담실 질문은 '마지막 선택'에 맞춰요(마지막 질문의 태그)
  const last = tags[tags.length - 1] ?? (real ? "real" : "heart");
  const concern: ConcernRoomKey = last === "real" ? "money" : "love";
  const question = concernRoom(concern).questions[concern === "money" ? 1 : 0];
  return real
    ? { tag: "real", title: "현실파 보름이 타입", line: "든든한 기반부터 챙기는 편이야 ❄️", img: "/images/friend-rabbit.webp", concern, question, machine: "machine-money" }
    : { tag: "heart", title: "마음파 몽실이 타입", line: "사람과 설렘을 먼저 챙기는 편이야 ❄️", img: "/images/friend-panda.webp", concern, question, machine: "machine-love" };
}

/* ───────── 팝업을 보여 줄지 ───────── */

export const BALANCE_SEEN_KEY = "wanna500:balance:seen:v1";
export const BALANCE_HIDE_KEY = "wanna500:balance:hide:v1";
export const BALANCE_VOTED_KEY = "wanna500:balance:voted:v1";

export interface PopupState {
  /** 이미 한 번 보여 줬어요(첫 방문자에게만 보여 줘요) */
  seen: boolean;
  /** "오늘은 그만 보기"/닫기로 숨긴 날(KST) */
  hiddenDay: string | null;
  today: string;
  /** 이미 뽑기를 했거나 상담실을 써 본 기기 */
  usedService: boolean;
  /** 오픈 안내 팝업이 아직 떠 있거나 뜰 차례예요 */
  openNoticePending: boolean;
}

export function shouldShowBalance(s: PopupState): boolean {
  if (s.seen) return false;
  if (s.hiddenDay === s.today) return false;
  if (s.usedService) return false;
  if (s.openNoticePending) return false;
  return true;
}

/** SNS 유입(UTM·광고 표시)이 있으면 더 빨리, 아니면 천천히 띄워요 (밀리초). 입력칸을 가리지 않게 기본은 느리게. */
export function popupDelayMs(search: string): number {
  return /[?&]utm_source=/.test(search) ? 4000 : 9000;
}
