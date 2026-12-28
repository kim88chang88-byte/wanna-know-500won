/*
 * 상담실 맛보기: 로그인하기 전에 /preview 에서 질문 하나를 골라 상담실 화면으로 짧은 답을 봐요.
 * AI 를 부르지 않고 내 일간과 그해의 기운으로 계산해요. 그래서 비용이 없고, 같은 입력이면 늘 같은 답이에요.
 */
import { tenGodOf, type TenGod } from "@/lib/ai/dailyFacts";
import type { ChatCtx } from "@/lib/chatContext";
import { concernRoom, concernSummary } from "@/lib/concernRooms";
import { PREVIEW_TOPIC_INFO, type PreviewTopic } from "@/lib/previewLanding";
import { calculateSaju } from "@/lib/saju/calculate";
import { STEMS, type Element } from "@/lib/saju/constants";
import type { SajuChart } from "@/lib/saju/types";

const OWN_QUESTIONS: Partial<Record<PreviewTopic, readonly string[]>> = {
  general: ["내년엔 뭘 먼저 챙기면 좋을까?", "요즘 일이 잘 안 풀리는 것 같아", "나는 어떤 때 힘이 잘 날까?"],
  health: ["요즘 자꾸 지치는데 어떻게 쉬면 좋을까?", "내년에 생활 리듬을 어떻게 잡을까?", "스트레스를 덜 받으려면?"],
  study: ["내년 시험, 준비를 어떻게 하면 좋을까?", "집중이 잘 안 되는데 어쩌지?", "나한테 맞는 공부 방식은 뭘까?"],
};

export function tasteQuestions(topic: PreviewTopic): readonly string[] {
  const key = PREVIEW_TOPIC_INFO[topic].concern;
  return key ? concernRoom(key).questions : OWN_QUESTIONS[topic]!;
}

/** 로그인 뒤에 이어 갈 방. 고민 방이 있는 주제는 그 방, 나머지는 도리의 오늘 방 (둘 다 하루 3번 무료) */
export function tasteCtx(topic: PreviewTopic, line = ""): ChatCtx {
  const key = PREVIEW_TOPIC_INFO[topic].concern;
  return key ? { kind: "reading", concern: key, summary: concernSummary(key) } : { kind: "daily", summary: line };
}

const SELF: Record<Element, { name: string; trait: string }> = {
  wood: { name: "나무(木)", trait: "곧게 자라려는 힘이 있어서, 한번 정한 방향은 꾸준히 밀고 가는 편이야" },
  fire: { name: "불(火)", trait: "밝고 빠른 힘이 있어서, 마음이 끌리면 바로 움직이는 편이야" },
  earth: { name: "흙(土)", trait: "든든하게 받쳐 주는 힘이 있어서, 서두르기보다 차분히 살피는 편이야" },
  metal: { name: "쇠(金)", trait: "맺고 끊는 힘이 있어서, 기준이 분명하고 마무리를 잘하는 편이야" },
  water: { name: "물(水)", trait: "유연하게 흐르는 힘이 있어서, 상황을 읽고 맞춰 가는 편이야" },
};

/** 그해 하늘의 기운이 나에게 어떻게 들어오는지 (십성) */
const YEAR: Record<TenGod, string> = {
  비견: "내 생각대로 해 보고 싶은 마음이 커지는 해야. 혼자 다 지기보다 같이 갈 사람을 챙기면 좋아.",
  겁재: "사람도 일도 북적이는 해야. 돈과 말은 한 번 더 확인하면 좋아.",
  식신: "갈고닦은 걸 여유 있게 꺼내 보이기 좋은 해야.",
  상관: "하고 싶은 말과 아이디어가 늘어나는 해야. 표현은 부드럽게 할수록 잘 통해.",
  편재: "움직이는 만큼 새 기회를 만나기 좋은 해야. 고르는 눈이 중요해.",
  정재: "차근차근 쌓은 것이 눈에 보이기 좋은 해야.",
  편관: "할 일이 늘지만 해내면 실력이 크게 남는 해야. 쉬는 날을 먼저 잡아 둬.",
  정관: "믿음과 인정을 쌓기 좋은 해야. 정해진 절차를 잘 타면 힘이 돼.",
  편인: "방향을 다시 생각해 보기 좋은 해야. 답을 너무 빨리 정하지 않아도 돼.",
  정인: "배우고 도움받기 좋은 해야. 먼저 물어보면 길이 열려.",
};

const TIP: Record<PreviewTopic, readonly [string, string, string]> = {
  general: ["제일 오래 미뤄 둔 것 하나를 골라 첫 달에 시작해 봐.", "한꺼번에 풀려 하지 말고, 오늘 끝낼 수 있는 것 하나부터 끝내 봐.", "힘이 났던 순간 세 가지를 적어 보면 공통점이 보일 거야."],
  love: ["마음이 가는 쪽에 가벼운 안부부터 건네 봐.", "평소와 다른 자리에 한 번 더 나가 보는 것부터 해 봐.", "서운한 건 쌓아 두지 말고 작을 때 말해 봐."],
  work: ["잘한다는 말을 들었던 일 세 가지를 먼저 적어 봐.", "옮길지 정하기 전에, 관심 있는 곳의 조건부터 비교해 봐.", "해낸 일을 짧게 기록해서 보여 줄 수 있게 만들어 봐."],
  money: ["한 달 고정 지출부터 한 줄씩 적어 봐.", "들어오는 때를 기다리기 전에, 받을 돈과 나갈 돈의 날짜를 맞춰 봐.", "적은 금액이라도 먼저 떼어 두는 날을 정해 봐."],
  health: ["잠드는 시간부터 일정하게 맞춰 봐.", "아침 햇빛 10분처럼 작은 것 하나를 먼저 고정해 봐.", "하루에 아무것도 안 하는 10분을 달력에 넣어 봐."],
  study: ["시험일부터 거꾸로 주 단위 계획을 세워 봐.", "25분만 집중하고 5분 쉬는 것부터 해 봐.", "읽고 끝내지 말고, 안 보고 설명해 보는 방식을 써 봐."],
};

/** 맛보기 답 (문단 사이는 빈 줄). 고른 질문 번호가 없으면 null */
export function tasteAnswer(chart: Pick<SajuChart, "day">, topic: PreviewTopic, index: number, today: { year: number; month: number }): string | null {
  const tip = TIP[topic][index];
  const stem = STEMS.find((x) => x.hanja === chart.day.stem);
  if (!tip || !stem) return null;
  // 12월에는 다가오는 해를 봐요
  const year = today.month === 12 ? today.year + 1 : today.year;
  const yearStem = calculateSaju({ year, month: 6, day: 15, calendar: "solar", gender: "female" }).year.stem;
  const self = SELF[stem.element];
  return [`너는 타고난 기운이 ${self.name}야. ${self.trait}.`, `${year}년은 너에게 ${YEAR[tenGodOf(chart.day.stem, yearStem)]}`, `${tip} 더 자세한 때와 방법은 이어서 같이 보자 ❄️`].join("\n\n");
}

/* ───────── 로그인하고 돌아와 상담실에서 이어 가기 (20분만 이 기기에) ───────── */

export const TASTE_KEY = "wanna500:after-login-taste:v1";
export const TASTE_BIRTH_KEY = "wanna500:taste-birth:v1";
const TTL_MS = 20 * 60 * 1000;

type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void };

export interface Taste {
  topic: PreviewTopic;
  question: string;
  answer: string;
  line: string;
}

export function saveTaste(store: Store | null, t: Taste, birthDate: string, now: number = Date.now()): void {
  try {
    store?.setItem(TASTE_KEY, JSON.stringify({ ...t, at: now }));
    store?.setItem(TASTE_BIRTH_KEY, JSON.stringify({ date: birthDate, at: now }));
  } catch {
    /* 저장이 안 되면 로그인 뒤에 다시 물어보면 돼요 */
  }
}

function read(store: Store | null, key: string, now: number): Record<string, unknown> | null {
  try {
    const v = JSON.parse(store?.getItem(key) || "null") as Record<string, unknown> | null;
    return v && typeof v.at === "number" && now >= v.at && now - v.at <= TTL_MS ? v : null;
  } catch {
    return null;
  }
}

/** 꺼내면서 지워요 */
export function takeTaste(store: Store | null, now: number = Date.now()): Taste | null {
  const v = read(store, TASTE_KEY, now);
  try {
    store?.removeItem?.(TASTE_KEY);
  } catch {
    /* 무시 */
  }
  if (!v || typeof v.topic !== "string" || !Object.prototype.hasOwnProperty.call(PREVIEW_TOPIC_INFO, v.topic)) return null;
  const topic = v.topic as PreviewTopic;
  if (typeof v.question !== "string" || !tasteQuestions(topic).includes(v.question) || typeof v.answer !== "string") return null;
  return { topic, question: v.question, answer: v.answer.slice(0, 600), line: typeof v.line === "string" ? v.line.slice(0, 200) : "" };
}

/** 상담실의 '내 생일' 창에 미리 채워 둘 날짜 (YYYY-MM-DD, 양력) */
export function tasteBirthDate(store: Store | null, now: number = Date.now()): string {
  const d = read(store, TASTE_BIRTH_KEY, now)?.date;
  return typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
}
