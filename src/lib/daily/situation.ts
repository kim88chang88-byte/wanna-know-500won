import { buildDailyFacts, branchRelation, tenGodOf, type TenGod } from "@/lib/ai/dailyFacts";
import { dayIndex, hourPillar } from "@/lib/saju/ganzhi";
import type { MonthChart } from "@/lib/daily/monthly";
import type { SajuChart } from "@/lib/saju/types";

/*
 * "상황 골라 뽑기": 지금 고민 하나를 고르면 오늘 해도 좋은지 답해 줘요. AI 를 부르지 않고
 * 오늘 일진·시간 간지와 내 사주의 관계로 계산해요. 같은 사람·같은 날·같은 상황이면 늘 같아요.
 * 결과를 장담하는 말, 겁주는 말, 투자·건강에 대한 단정은 쓰지 않아요.
 */

export type SituationKey = "confess" | "interview" | "spend" | "exam" | "makeup" | "change";
/** 0 = 좋아, 1 = 조심해서, 2 = 오늘은 준비만 */
export type Tier = 0 | 1 | 2;

interface Situation {
  emoji: string;
  name: string;
  /** 뽑기에 넘기는 운세 이름이자 결과 제목 */
  question: string;
  chatLabel: string;
  /** 상담실 주제 줄. 여기 든 낱말(연애·재물·성공)로 상담가가 정해져요 */
  chatTopic: string;
  /** 십성별 점수 */
  base: Record<TenGod, number>;
  verdict: readonly [string, string, string];
  /** "좋은 때" 뒤에 붙는 할 일 */
  when: string;
  care: readonly [string, string];
  /** 한마디(상대에게 할 말 또는 나에게 할 말), 점수 단계별 */
  say: readonly [string, string, string];
}

const scores = (비견: number, 겁재: number, 식신: number, 상관: number, 편재: number, 정재: number, 편관: number, 정관: number, 편인: number, 정인: number): Record<TenGod, number> => ({ 비견, 겁재, 식신, 상관, 편재, 정재, 편관, 정관, 편인, 정인 });

export const SITUATIONS: Record<SituationKey, Situation> = {
  confess: {
    emoji: "💌",
    name: "고백·연락",
    question: "오늘 고백해도 될까?",
    chatLabel: "뭐라고 보낼지 몽실이랑 정하기",
    chatTopic: "연애운 · 고백·연락",
    base: scores(70, 60, 85, 72, 82, 84, 66, 86, 64, 76),
    verdict: ["오늘은 마음을 꺼내 봐도 좋은 날이야.", "가볍게 떠보기부터. 큰 말은 분위기를 보고.", "오늘은 안부까지만. 진심은 며칠 뒤가 더 좋아."],
    when: "짧게 안부 묻기",
    care: ["서운했던 얘기를 같이 꺼내지 않기", "답이 늦어도 연달아 보내지 않기"],
    say: ["“너랑 얘기하면 좋아. 이번 주에 잠깐 볼래?”", "“요즘 어떻게 지내? 문득 생각났어.”", "“날 춥다. 따뜻하게 하고 다녀.”"],
  },
  interview: {
    emoji: "🎤",
    name: "면접·발표",
    question: "오늘 면접·발표 잘 될까?",
    chatLabel: "예상 질문 룡이랑 연습하기",
    chatTopic: "성공운 · 면접·발표",
    base: scores(74, 64, 82, 80, 76, 80, 70, 88, 70, 86),
    verdict: ["준비한 만큼 잘 전해지는 날이야.", "첫 문장만 다듬으면 충분히 괜찮아.", "욕심내기보다 아는 것을 또박또박 말하는 날이야."],
    when: "첫 1분 소리 내어 연습하기",
    care: ["말이 빨라지면 한 박자 쉬기", "모르는 건 아는 척하지 않기"],
    say: ["“준비한 걸 보여 주기만 하면 돼.”", "“천천히 말해도 괜찮아.”", "“하나만 확실히 전하면 성공이야.”"],
  },
  spend: {
    emoji: "💳",
    name: "큰 지출",
    question: "오늘 이거 사도 될까?",
    chatLabel: "살지 말지 보름이랑 따져보기",
    chatTopic: "재물운 · 큰 지출",
    base: scores(68, 55, 76, 64, 72, 88, 62, 84, 70, 80),
    verdict: ["따져 봤다면 오늘 결정해도 괜찮아.", "하루만 더 비교해 보고 정하자.", "오늘은 장바구니에 담아만 두자."],
    when: "가격·조건 다시 비교하기",
    care: ["‘오늘만’ 문구에 서두르지 않기", "할부·해지 조건을 건너뛰지 않기"],
    say: ["“필요한 게 맞아. 예산 안이면 좋아.”", "“내일도 갖고 싶으면 그때 사자.”", "“지금 안 사도 큰일 안 나.”"],
  },
  exam: {
    emoji: "📚",
    name: "시험·공부",
    question: "오늘 공부 잘 될까?",
    chatLabel: "공부 계획 룡이랑 짜기",
    chatTopic: "성공운 · 시험·공부",
    base: scores(76, 62, 80, 70, 66, 78, 74, 82, 86, 90),
    verdict: ["머리에 잘 들어오는 날이야. 어려운 것부터.", "짧게 여러 번 나눠 하면 잘 돼.", "새 진도보다 복습이 맞는 날이야."],
    when: "제일 어려운 단원 25분",
    care: ["휴대폰을 책상 위에 두지 않기", "밤새우는 것으로 때우지 않기"],
    say: ["“오늘의 25분이 제일 세.”", "“한 장만 펴면 시작이야.”", "“아는 걸 다시 보는 것도 공부야.”"],
  },
  makeup: {
    emoji: "🤝",
    name: "화해·대화",
    question: "오늘 화해해도 될까?",
    chatLabel: "뭐라고 말할지 몽실이랑 정하기",
    chatTopic: "연애·관계운 · 화해·대화",
    base: scores(76, 58, 86, 60, 72, 80, 62, 84, 70, 88),
    verdict: ["먼저 손 내밀기 좋은 날이야.", "짧은 사과나 인사부터 건네 보자.", "오늘은 마음을 정리하고, 말은 하루 뒤에."],
    when: "조용히 먼저 말 걸기",
    care: ["누가 맞았는지부터 따지지 않기", "지난 일까지 한꺼번에 꺼내지 않기"],
    say: ["“그때 내 말이 셌어. 미안해.”", "“잠깐 얘기할 수 있어? 듣고 싶어.”", "(보내기 전 메모) “내가 진짜 서운했던 건 뭘까?”"],
  },
  change: {
    emoji: "🧳",
    name: "이직·변화",
    question: "오늘 결심해도 될까?",
    chatLabel: "옮길지 말지 룡이랑 정리하기",
    chatTopic: "성공운 · 이직·변화",
    base: scores(72, 58, 78, 70, 84, 76, 74, 86, 68, 82),
    verdict: ["한 걸음 내디뎌 보기 좋은 날이야.", "알아보기는 오늘, 확답은 조건을 본 뒤에.", "오늘은 결정보다 정리가 먼저야."],
    when: "공고·조건 하나 확인하기",
    care: ["홧김에 그만둔다고 말하지 않기", "좋은 말만 듣고 정하지 않기"],
    say: ["“바라는 조건 세 가지는 분명해.”", "“알아보는 건 손해가 아니야.”", "“지금은 적어 두고, 내일 다시 읽자.”"],
  },
};

export const SITUATION_KEYS = Object.keys(SITUATIONS) as SituationKey[];

/** 운세 이름이 상황 질문이면 그 키, 아니면 null */
export function situationOf(fortune: unknown): SituationKey | null {
  return SITUATION_KEYS.find((k) => SITUATIONS[k].question === fortune) ?? null;
}

/** 낮 시간대(7시~21시)의 시작 시각 */
const HOURS = [7, 9, 11, 13, 15, 17, 19];

function civil(dayKey: string, plus = 0) {
  const [y, m, d] = dayKey.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + plus));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

function scoreOn(chart: MonthChart, key: SituationKey, date: { year: number; month: number; day: number }): number {
  const facts = buildDailyFacts(chart as SajuChart, date);
  let score = SITUATIONS[key].base[facts.일간과의관계.십성];
  if (facts.일간합충?.includes("합")) score += 6;
  else if (facts.일간합충?.includes("충")) score -= 5;
  for (const r of facts.지지관계) score += r.includes(": 합") ? 5 : r.includes(": 충") ? -7 : -3;
  score += ((date.day * 7 + SITUATION_KEYS.indexOf(key) * 3) % 5) - 2;
  return Math.max(50, Math.min(97, score));
}

/** 오늘 낮 시간 중 이 상황에 가장 잘 맞는 두 시간. 시간 천간의 십성 점수와 내 일지와의 합·충으로 골라요. */
function bestHour(chart: MonthChart, key: SituationKey, dayKey: string): number {
  const stemIndex = dayIndex(civil(dayKey)) % 10;
  const rank = HOURS.map((hour) => {
    const p = hourPillar(stemIndex, hour);
    const rel = branchRelation(p.branch, chart.day.branch);
    return { hour, score: SITUATIONS[key].base[tenGodOf(chart.day.stem, p.stem)] + (rel === "합" ? 8 : rel === "충" ? -10 : rel === "해" ? -4 : 0) };
  });
  return rank.reduce((a, b) => (b.score > a.score ? b : a)).hour;
}

const part = (h: number) => (h < 12 ? "오전" : h === 12 ? "낮" : h < 18 ? "오후" : "저녁");
const clock = (h: number) => `${h > 12 ? h - 12 : h}시`;
/** "오전 11시~오후 1시"처럼, 끝 시각의 때가 같으면 한 번만 말해요. */
const span = (a: number, b: number) => `${part(a)} ${clock(a)}~${part(a) === part(b) || (part(a) === "저녁" && b > 18) ? "" : `${part(b)} `}${clock(b)}`;

export interface SituationResult {
  score: number;
  tier: Tier;
  verdict: string;
  /** 예: "저녁 7시~9시, 짧게 안부 묻기" */
  good: string;
  care: string;
  say: string;
  /** 앞으로 2주 안에서 점수가 높은 두 날 (날짜순) */
  nextDays: Array<{ month: number; day: number; score: number }>;
}

/** dayKey 는 한국 날짜 "YYYY-MM-DD" */
export function situationResult(chart: MonthChart, key: SituationKey, dayKey: string): SituationResult {
  const s = SITUATIONS[key];
  const today = civil(dayKey);
  const score = scoreOn(chart, key, today);
  const tier: Tier = score >= 82 ? 0 : score >= 68 ? 1 : 2;
  const hour = bestHour(chart, key, dayKey);
  const ahead = Array.from({ length: 14 }, (_, i) => {
    const d = civil(dayKey, i + 1);
    return { month: d.month, day: d.day, score: scoreOn(chart, key, d), at: i };
  });
  const picked: typeof ahead = [];
  for (const d of [...ahead].sort((a, b) => b.score - a.score || a.at - b.at)) {
    if (picked.length === 2) break;
    if (picked.every((p) => Math.abs(p.at - d.at) >= 2)) picked.push(d);
  }
  return {
    score,
    tier,
    verdict: s.verdict[tier],
    good: `${span(hour, hour + 2)}, ${s.when}`,
    care: s.care[today.day % 2],
    say: s.say[tier],
    nextDays: picked.sort((a, b) => a.at - b.at).map(({ month, day, score: n }) => ({ month, day, score: n })),
  };
}
