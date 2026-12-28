import type { TenGod } from "@/lib/ai/dailyFacts";
import type { ConcernId } from "@/lib/concerns";
import { monthReport, scoreOfMonth, type MonthChart } from "./monthly";

/*
 * 이번 달 운세에서 고른 고민 하나에 맞춰, 그 일에 좋은 날과 조심할 날을 골라요. AI 를 부르지 않아요.
 * 좋은 날·조심할 날은 그 일과 어울리는 십성의 날 중에서 점수로 정해요. (같은 사람·같은 달이면 늘 같아요)
 */

export type MonthPickId = Extract<ConcernId, "mflow" | "mspend" | "mwork" | "mjob" | "mpeople" | "mconfess" | "mcouple" | "mmeet" | "mbody" | "mdate">;

interface PickRule {
  /** 카드 제목에 쓰는 짧은 이름 */
  short: string;
  /** "이번 달은 N째 주에 ~ 좋아." */
  verb: string;
  who: "도리" | "몽실이" | "룡이" | "보름이" | "호야";
  /** 상담실 첫 줄 "주제:". 이 말로 상담가가 정해져요(chatRooms.roomCharacter). null 이면 월 운세 그대로(도리). */
  topic: string | null;
  good: readonly TenGod[];
  care: readonly TenGod[];
  goodAct: string;
  careAct: string;
}

export const MONTH_PICKS: Record<MonthPickId, PickRule> = {
  mflow: { short: "돈의 흐름", verb: "돈 문제를 챙기기", who: "보름이", topic: "재물 고민", good: ["정재", "식신"], care: ["겁재", "편재"], goodAct: "들어올 돈·나갈 돈 정리하기", careAct: "충동 결제 참기" },
  mspend: { short: "큰 지출", verb: "큰 결제를 정하기", who: "보름이", topic: "재물 고민", good: ["정재", "정인"], care: ["겁재", "상관"], goodAct: "조건 비교하고 결제하기", careAct: "큰 결제는 하루 미루기" },
  mwork: { short: "일·시험 결과", verb: "실력을 보여 주기", who: "룡이", topic: "일·시험 고민", good: ["정관", "정인"], care: ["상관", "편인"], goodAct: "제출·발표·지원하기", careAct: "마감 직전에 방향 바꾸지 않기" },
  mjob: { short: "이직·퇴사", verb: "다음 자리를 알아보기", who: "룡이", topic: "진로 고민", good: ["정관", "편재"], care: ["상관", "겁재"], goodAct: "공고 살펴보고 지원하기", careAct: "욱해서 그만둔다고 말하지 않기" },
  mpeople: { short: "사람 관계", verb: "사람과 풀어 가기", who: "도리", topic: null, good: ["식신", "정인"], care: ["상관", "겁재"], goodAct: "먼저 밥 한 끼 제안하기", careAct: "센 말은 바로 보내지 않기" },
  mconfess: { short: "연락·고백", verb: "마음을 전하기", who: "몽실이", topic: "연애 고민", good: ["식신", "정관", "정재"], care: ["편관", "겁재"], goodAct: "가볍게 먼저 연락하기", careAct: "답장 재촉하지 않기" },
  mcouple: { short: "지금 만남", verb: "둘만의 시간을 갖기", who: "몽실이", topic: "연애 고민", good: ["식신", "정인"], care: ["상관", "편관"], goodAct: "좋아하는 곳 같이 가기", careAct: "서운한 말 몰아서 하지 않기" },
  mmeet: { short: "새로운 만남", verb: "새 사람을 만나기", who: "몽실이", topic: "연애 고민", good: ["편재", "식신"], care: ["편인", "겁재"], goodAct: "모임·소개 자리에 나가기", careAct: "첫인상만으로 넘겨짚지 않기" },
  mbody: { short: "컨디션·체력", verb: "몸을 돌보기", who: "호야", topic: "건강·컨디션 고민", good: ["식신", "정인"], care: ["편관", "겁재"], goodAct: "가볍게 걷고 일찍 자기", careAct: "무리한 약속 잡지 않기" },
  mdate: { short: "중요한 날짜", verb: "약속과 결정을 잡기", who: "도리", topic: null, good: ["정관", "정인", "정재"], care: ["편관", "상관"], goodAct: "약속·계약 날짜로 잡기", careAct: "큰 결정은 피하기" },
};

export const isMonthPick = (v: unknown): v is MonthPickId => typeof v === "string" && Object.prototype.hasOwnProperty.call(MONTH_PICKS, v);

const WEEK = ["첫째", "둘째", "셋째", "넷째"] as const;

export interface PickResult {
  line: string;
  good: { day: number; act: string };
  care: { day: number; act: string };
}

export function pickResult(chart: MonthChart, key: string, id: MonthPickId): PickResult {
  const rule = MONTH_PICKS[id];
  const { days } = scoreOfMonth(chart, key);
  const month = monthReport(chart, key);
  // 위의 달력과 어긋나지 않게, 거기서 조심이라고 한 날은 좋은 날로, 좋다고 한 날은 조심으로 고르지 않아요.
  const goodDays = days.filter((d) => rule.good.includes(d.god) && d.day !== month.care.day);
  const careDays = days.filter((d) => rule.care.includes(d.god) && !month.good.some((g) => g.day === d.day));
  const good = goodDays.reduce((a, b) => (b.score > a.score ? b : a));
  const care = careDays.reduce((a, b) => (b.score < a.score ? b : a));
  const week = Math.min(3, Math.floor((good.day - 1) / 7));
  return { line: `이번 달은 ${WEEK[week]} 주에 ${rule.verb} 좋아.`, good: { day: good.day, act: rule.goodAct }, care: { day: care.day, act: rule.careAct } };
}
