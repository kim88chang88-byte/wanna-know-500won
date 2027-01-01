import { kstDay } from "@/lib/db/kst";

/*
 * 도란톡 기분 체크인. 입장할 때 오늘 기분을 이모지 5단계로 고르고(건너뛰어도 돼요), 도리가 그 기분에 맞춰 첫 인사를 건네요.
 * 하루에 한 번만 묻고, 고른 값은 이 기기에 "날짜 + 단계"만 남겨요. 서버로 보내지 않고 기억 메모에도 넣지 않아요.
 */
const KEY = "wanna500:chat:mood:v1";

export const MOODS = [
  { level: 1, emoji: "😞", label: "많이 힘들어" },
  { level: 2, emoji: "😕", label: "좀 지쳤어" },
  { level: 3, emoji: "😐", label: "그냥 그래" },
  { level: 4, emoji: "🙂", label: "괜찮아" },
  { level: 5, emoji: "😄", label: "기분 좋아" },
] as const;

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** 오늘 이미 물었으면 기록을 돌려줘요. level 이 null 이면 건너뛴 거예요. 없으면 undefined(아직 안 물음). */
export function readMood(st: Store | null, now: Date = new Date()): { level: MoodLevel | null } | undefined {
  try {
    const raw = st?.getItem(KEY);
    if (!raw) return undefined;
    const [day, v] = raw.split("|");
    if (day !== kstDay(now)) return undefined;
    if (v === "skip") return { level: null };
    const n = Number(v);
    return n >= 1 && n <= 5 && Number.isInteger(n) ? { level: n as MoodLevel } : undefined;
  } catch {
    return undefined;
  }
}

/** 오늘 물어야 하나요? (오늘 한 번이라도 고르거나 건너뛰었으면 다시 묻지 않아요) */
export function shouldAskMood(st: Store | null, now: Date = new Date()): boolean {
  return readMood(st, now) === undefined;
}

export function saveMood(st: Store | null, level: MoodLevel | null, now: Date = new Date()): void {
  try {
    st?.setItem(KEY, `${kstDay(now)}|${level ?? "skip"}`);
  } catch {
    /* 저장이 안 돼도 이번 화면에서는 넘어가요 */
  }
}

export const isLowMood = (level: MoodLevel | null | undefined): boolean => level === 1 || level === 2;

const LINES: Record<MoodLevel, string> = {
  1: "오늘 많이 힘들었구나. 천천히, 말하고 싶은 만큼만 얘기해 줘.",
  2: "오늘 좀 지쳤구나. 무리하지 말고 편하게 말해 줘.",
  3: "오늘은 그냥 그런 날이구나. 편하게 얘기해 줘.",
  4: "괜찮은 하루구나! 궁금한 거 편하게 물어봐.",
  5: "기분 좋은 날이네! 궁금한 거 같이 들여다보자.",
};

/** 기분에 맞춘 첫 인사 한 줄. 힘든 기분(1~2단계)이면 놀이 연출 없이 차분하게, 기대도록 붙잡는 말은 쓰지 않아요. */
export function moodGreeting(level: MoodLevel, who: string): string {
  return isLowMood(level) ? `${who}야, ${LINES[level]}` : `${who}야! ${LINES[level]}`;
}
