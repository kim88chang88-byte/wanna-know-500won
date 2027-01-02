import { buildDailyFacts, kstToday, tenGodOf, type TenGod } from "@/lib/ai/dailyFacts";
import { dayPillar } from "@/lib/saju/ganzhi";
import { calculateSaju } from "@/lib/saju/calculate";
import type { SajuChart } from "@/lib/saju/types";

/*
 * "이번 달 운세". AI 를 부르지 않고 그 달의 월주와 하루하루 일진이 내 사주와 맺는 관계로 계산해요.
 * 그래서 같은 사람·같은 달이면 늘 같고(보관함에서 다시 봐도 같아요), 달이 바뀌면 달라져요.
 * 겁주는 말, 병·투자에 대한 단정은 쓰지 않아요.
 */

/** 이 날짜부터는 다음 달 운세를 열어 줘요. */
export const NEXT_MONTH_FROM = 25;

export type MonthChart = Pick<SajuChart, "day" | "month">;

const pad = (n: number) => String(n).padStart(2, "0");

function shiftMonth(key: string, by: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

/** 지금 열려 있는 달 "YYYY-MM" (한국 날짜 기준) */
export function openMonthKey(now: Date = new Date()): string {
  const t = kstToday(now);
  const key = `${t.year}-${pad(t.month)}`;
  return t.day >= NEXT_MONTH_FROM ? shiftMonth(key, 1) : key;
}

export const monthNumber = (key: string) => Number(key.slice(5));

/** 뽑기에 넘기는 운세 이름. 예: "2027년 1월 운세" */
export function monthFortune(key: string): string {
  return `${key.slice(0, 4)}년 ${monthNumber(key)}월 운세`;
}

/** 운세 이름이 월 운세면 "YYYY-MM", 아니면 null */
export function monthKeyOf(fortune: unknown): string | null {
  if (typeof fortune !== "string") return null;
  const m = /^(20\d\d)년 (1[0-2]|[1-9])월 운세$/.exec(fortune);
  return m ? `${m[1]}-${pad(Number(m[2]))}` : null;
}

export const GOD_SCORE: Record<TenGod, number> = { 식신: 87, 정인: 85, 정관: 84, 정재: 83, 편재: 80, 비견: 76, 편인: 73, 상관: 71, 편관: 68, 겁재: 65 };

/** 그 달 전체의 한 줄 */
const MONTH_LINE: Record<TenGod, string> = {
  비견: "내 페이스를 찾는 달이야.",
  겁재: "활기는 넘치지만 지갑과 말은 한 번 더 챙기는 달이야.",
  식신: "여유 있게 실력이 나오는 달이야.",
  상관: "표현이 살아나는 달이야. 말끝만 부드럽게.",
  편재: "움직일수록 기회가 보이는 달이야.",
  정재: "차곡차곡 쌓이는 달이야.",
  편관: "바쁘지만 해내면 크게 남는 달이야.",
  정관: "믿음과 인정이 쌓이는 달이야.",
  편인: "생각을 정리하고 방향을 잡는 달이야.",
  정인: "도움이 들어오고 충전되는 달이야.",
};

/** [좋은 날에 할 일, 조심할 날에 조심할 것] */
const DAY_ACT: Record<TenGod, readonly [string, string]> = {
  비견: ["내 방식대로 시작하기", "고집으로 부딪히지 않기"],
  겁재: ["함께할 사람에게 말 걸기", "큰 결제는 하루 미루기"],
  식신: ["만나서 맛있는 것 먹기", "편하다고 마감 미루지 않기"],
  상관: ["아이디어·의견 꺼내기", "센 말은 바로 보내지 않기"],
  편재: ["새 모임·공고 살펴보기", "한정 문구에 서두르지 않기"],
  정재: ["정산·저축 챙기기", "작은 일에 오래 매달리지 않기"],
  편관: ["미뤄 둔 일 끝내기", "무리한 약속 잡지 않기"],
  정관: ["신청·지원 넣기", "절차를 건너뛰지 않기"],
  편인: ["계획 다시 그려 보기", "답을 넘겨짚지 않기"],
  정인: ["도움 구하고 배우기", "기다리기만 하지 않기"],
};

const clamp = (n: number) => Math.max(50, Math.min(97, Math.round(n)));
const avg = (a: number[]) => a.reduce((s, n) => s + n, 0) / a.length;

function dayScore(chart: MonthChart, year: number, month: number, day: number): { day: number; score: number; god: TenGod } {
  const facts = buildDailyFacts(chart as SajuChart, { year, month, day });
  const god = facts.일간과의관계.십성;
  let score = GOD_SCORE[god];
  if (facts.일간합충?.includes("합")) score += 7;
  else if (facts.일간합충?.includes("충")) score -= 6;
  for (const r of facts.지지관계) score += r.includes(": 합") ? 6 : r.includes(": 충") ? -8 : -4;
  // 같은 점수가 몰리지 않게 그날 지지로 조금 흔들어요. (입력이 같으면 늘 같아요)
  score += (dayPillar({ year, month, day }).branch.charCodeAt(0) % 5) - 2;
  return { day, score: clamp(score), god };
}

export function scoreOfMonth(chart: MonthChart, key: string) {
  const [year, month] = key.split("-").map(Number);
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const days = Array.from({ length }, (_, i) => dayScore(chart, year, month, i + 1));
  // 월주는 절기에 바뀌어서, 그 달의 대부분을 차지하는 15일 기준으로 봐요.
  const god = tenGodOf(chart.day.stem, calculateSaju({ year, month, day: 15, calendar: "solar", gender: "female" }).month.stem);
  return { days, god, score: clamp(GOD_SCORE[god] * 0.6 + avg(days.map((d) => d.score)) * 0.4) };
}

export interface MonthReport {
  key: string;
  month: number;
  score: number;
  line: string;
  /** 1~7일, 8~14일, 15~21일, 22일~말일 평균 */
  weeks: number[];
  /** 가장 높은 주 (0부터) */
  bestWeek: number;
  good: Array<{ day: number; act: string }>;
  care: { day: number; act: string };
  prevMonth: number;
  diff: number;
  nextMonth: number;
}

export function monthReport(chart: MonthChart, key: string): MonthReport {
  const now = scoreOfMonth(chart, key);
  const weeks = [0, 1, 2, 3].map((w) => Math.round(avg(now.days.slice(w * 7, w === 3 ? undefined : (w + 1) * 7).map((d) => d.score))));
  const bestWeek = weeks.indexOf(Math.max(...weeks));
  const low = now.days.reduce((a, b) => (b.score < a.score ? b : a));
  const picked: typeof now.days = [];
  for (const d of [...now.days].sort((a, b) => b.score - a.score || a.day - b.day)) {
    if (picked.length === 3) break;
    // 같은 십성(할 일이 같아져요)은 겹치지 않게, 날짜도 붙지 않게 골라요.
    if (d.day !== low.day && picked.every((p) => p.god !== d.god && Math.abs(p.day - d.day) >= 3)) picked.push(d);
  }
  const prevKey = shiftMonth(key, -1);
  return {
    key,
    month: monthNumber(key),
    score: now.score,
    line: `${MONTH_LINE[now.god]} ${["첫째", "둘째", "셋째", "넷째"][bestWeek]} 주에 힘이 제일 세.`,
    weeks,
    bestWeek,
    good: picked.sort((a, b) => a.day - b.day).map((d) => ({ day: d.day, act: DAY_ACT[d.god][0] })),
    care: { day: low.day, act: DAY_ACT[low.god][1] },
    prevMonth: monthNumber(prevKey),
    diff: now.score - scoreOfMonth(chart, prevKey).score,
    nextMonth: monthNumber(shiftMonth(key, 1)),
  };
}

/** 보관함에 저장된 리포트의 네 기둥에서 일주·월주를 꺼내요. 모양이 다르면 null. */
export function monthChartOf(pillars: ReadonlyArray<{ key: string; full: string | null }>): MonthChart | null {
  const at = (key: string) => {
    const full = pillars.find((p) => p?.key === key)?.full;
    return typeof full === "string" && /^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(full) ? { stem: full[0], branch: full[1] } : null;
  };
  const day = at("day");
  const month = at("month");
  return day && month ? ({ day, month } as MonthChart) : null;
}
