import type { DailyFacts, TenGod } from "@/lib/ai/dailyFacts";
import { todayElement } from "@/lib/previewLanding";
import type { TodayStatement } from "./topicToday";
import { colorOfGanzhi, fillTip, TIP_POOL, TIPS_PER_GOD } from "./tips";

/*
 * 오늘의 도리 한마디. AI 를 부르지 않고, 오늘의 일진과 내 일간의 관계(십성)로 미리 써 둔 문장 중에서 골라요.
 * 같은 사람이 같은 날 열면 항상 같은 문장이 나오고, 날마다 조금씩 달라요. 겁주는 말은 쓰지 않아요.
 */

const LINES: Record<TenGod, readonly [string, string, string]> = {
  비견: [
    "오늘은 내 페이스가 제일 잘 맞는 날이야. 남과 비교하지 말고 내 속도대로 가 봐 🌿",
    "나랑 닮은 기운이 곁에 머무는 날이야. 마음 맞는 사람과 짧게라도 이야기해 보면 힘이 나.",
    "오늘은 ‘나다운 것’이 무기야. 평소 하던 방식 그대로 해도 충분히 잘 풀려.",
  ],
  겁재: [
    "오늘은 활기가 넘치는 날이야. 그 에너지를 좋아하는 일에 쏟으면 뿌듯함이 오래 가 ✨",
    "나눌수록 커지는 날이야. 작은 간식이나 인사 한마디를 나눠 보면 기분이 좋아져.",
    "마음이 앞서기 쉬운 날이라서, 결정은 한 번만 더 숨 고르고 하면 더 근사해져.",
  ],
  식신: [
    "맛있는 걸 먹거나 좋아하는 취미를 하면 마음이 사르르 풀리는 날이야 🍀",
    "오늘은 여유가 재능이야. 서두르지 않고 즐기는 만큼 좋은 생각이 떠올라.",
    "가벼운 수다와 웃음이 오늘의 보약이야. 편한 사람에게 안부를 건네 봐.",
  ],
  상관: [
    "오늘은 말솜씨와 아이디어가 반짝이는 날이야. 떠오른 생각을 메모해 두면 좋아 💡",
    "표현하고 싶은 마음이 커지는 날이야. 부드러운 말투를 고르면 내 매력이 더 잘 전해져.",
    "재치가 빛나는 날이야. 새로운 방식으로 해 보면 의외로 재미있는 결과가 나와.",
  ],
  편재: [
    "움직일수록 재미있는 일이 생기는 날이야. 가까운 곳이라도 한 바퀴 걸어 봐 🚶",
    "뜻밖의 기회가 슬쩍 지나가는 날이야. 눈과 귀를 조금만 더 열어 두면 좋아.",
    "새로운 사람이나 새로운 길이 반가운 날이야. 작은 시도 하나가 즐거움이 돼.",
  ],
  정재: [
    "차곡차곡 챙기는 일이 잘 맞는 날이야. 정리 하나만 끝내도 마음이 든든해져 🪙",
    "꾸준함이 빛나는 날이야. 오늘 한 작은 일이 나중에 고마운 선물이 돼.",
    "내 것을 알뜰히 돌보기 좋은 날이야. 하나를 정리하면 하나가 가벼워져.",
  ],
  편관: [
    "할 일을 하나씩 끝낼 때마다 뿌듯해지는 날이야. 제일 작은 것부터 시작해 봐 💪",
    "책임감이 든든한 힘이 되는 날이야. 해냈을 때 나에게 칭찬 한마디를 꼭 해 줘.",
    "조금 바쁘게 느껴져도 괜찮아. 한 걸음씩 가면 저녁엔 해낸 기분이 남아.",
  ],
  정관: [
    "약속과 규칙을 지키면 믿음이 쌓이는 날이야. 작은 약속부터 챙겨 봐 🤝",
    "단정하고 차분한 하루가 어울리는 날이야. 마무리를 깔끔하게 하면 마음도 맑아져.",
    "인정받는 기쁨이 슬쩍 찾아오는 날이야. 해 온 일을 스스로 한 번 돌아봐도 좋아.",
  ],
  편인: [
    "혼자 생각을 정리하기 좋은 날이야. 떠오르는 아이디어를 가볍게 적어 둬 📝",
    "직감이 또렷한 날이야. 마음이 끌리는 쪽을 한 번 믿어 봐도 좋아.",
    "새로운 걸 궁금해하기 좋은 날이야. 보고 싶던 영상이나 글을 하나 열어 봐.",
  ],
  정인: [
    "배우고 쉬면서 마음이 든든해지는 날이야. 따뜻한 차 한 잔의 여유를 챙겨 봐 🍵",
    "도움의 손길이 가까이 있는 날이야. 고마운 사람에게 안부를 전해 보면 좋아.",
    "오늘은 나를 돌보는 게 일이야. 잘 먹고 잘 쉬는 것만으로도 충분히 잘한 거야.",
  ],
};


/** 오늘 조심할 것: 겁주는 말 없이 "이것만 살짝 조심하면 더 좋아" 정도로만 말해요. */
const CAUTIONS: Record<TenGod, readonly [string, string, string]> = {
  비견: ["내 방식만 고집하면 곁에 있는 사람이 조금 서운할 수 있어.", "비교하는 마음이 올라오면 SNS는 잠깐 덮어 둬도 좋아.", "혼자 다 하려 하기보다 한 가지는 도움을 청해 봐."],
  겁재: ["기분 좋다고 한꺼번에 쓰거나 약속하면 저녁에 지칠 수 있어.", "빌려주거나 대신 내는 일은 오늘만 한 번 더 생각해 봐.", "마음이 앞서 말이 빨라지면 한 박자만 쉬어 봐."],
  식신: ["편하다고 늘어지면 미룬 일이 저녁에 몰릴 수 있어.", "맛있는 건 좋지만 야식은 내일 아침이 무거워질 수 있어.", "여유를 즐기되 알람 하나는 켜 두면 든든해."],
  상관: ["재치 있는 말이 가끔은 날카롭게 들릴 수 있으니 끝은 부드럽게.", "농담이 앞서면 진심이 안 전해질 때가 있어, 한마디는 따뜻하게.", "떠오른 불만을 바로 보내기보다 10분만 두었다 보내 봐."],
  편재: ["이것저것 손대다 하나도 못 끝낼 수 있으니 오늘 할 일 하나만 정해 봐.", "충동 구매 버튼은 한 번 더 숨 고르고 눌러 봐.", "솔깃한 제안은 바로 답하지 말고 하루만 두어도 늦지 않아."],
  정재: ["너무 꼼꼼하면 시작이 늦어져, 80%만 해도 충분해.", "작은 지출에 마음이 쓰여도 오늘은 너무 따지지 않아도 괜찮아.", "다 챙기려다 지칠 수 있으니 쉬는 시간도 일정에 넣어 줘."],
  편관: ["몰아붙이면 몸이 먼저 지칠 수 있으니 중간에 물 한 잔 마셔.", "압박감이 느껴지면 한 번에 다 하지 말고 쪼개서 해 봐.", "무리한 약속은 오늘은 살짝 줄여 두는 게 좋아."],
  정관: ["규칙에 너무 매이면 마음이 딱딱해질 수 있어, 오늘은 조금 풀어 줘.", "남의 눈을 의식하느라 하고 싶은 말을 삼키지는 않았는지 살펴봐.", "완벽하게 하려다 늦어지지 않게 마감만 정해 둬."],
  편인: ["생각이 깊어지면 걱정으로 번질 수 있으니 산책으로 환기해 봐.", "혼자 정리하다 연락을 놓칠 수 있어, 답장 하나는 먼저 해 줘.", "결정을 미루기만 하지 말고 작은 것부터 골라 봐."],
  정인: ["편안함에 기대다 새로운 시도가 늦어질 수 있어.", "도움을 받는 것도 좋지만 오늘은 내 몫 하나는 직접 해 봐.", "쉬는 날이라도 수면 시간만은 지켜 주면 좋아."],
};

/** 오늘 글자와 내 일간이 합이거나 부딪힐 때 덧붙이는 부드러운 한 줄 */
const COMBINE_ADD = "오늘 글자와 내 일간이 서로 끌리는 날이라, 사람 사이가 한결 편안해질 수 있어.";
const CLASH_ADD = "오늘은 자극이 조금 있는 날이라, 가볍게 몸을 움직이면 활력으로 바뀌어.";

/** 십성별 기본 행운 점수. 합이면 올라가고 충이면 조금 내려가요. 낮아도 55점 아래로는 가지 않아요.
 * 등급은 90 대길 / 80 길 / 70 소길 / 그 아래 쉬어가는 날. (11-15: 기본 점수를 +6 올려서, 점수는 높아지고 등급 기준은 10점 단위로 정리했어요) */
const BASE_LUCK: Record<TenGod, number> = { 식신: 88, 정인: 87, 정재: 85, 정관: 83, 편재: 81, 비견: 79, 상관: 77, 편인: 75, 겁재: 73, 편관: 71 };

export type LuckGrade = "대길" | "길" | "소길" | "쉬어가는 날";

/** 응원 한 줄: 점수대마다 세 문장. 점수가 낮은 날도 “쉬어 가도 괜찮다”로 따뜻하게 말해요. */
const CHEERS: Record<LuckGrade, readonly [string, string, string]> = {
  대길: ["오늘은 운이 반짝이는 날이야. 하고 싶던 일에 용기 내 봐, 도리가 응원할게 ✨", "좋은 기운이 가득한 날이야. 오늘의 나를 마음껏 믿어 줘 🌟", "오늘 하루가 선물 같을 거야. 웃을 일이 하나쯤은 꼭 생겨 🍀"],
  길: ["오늘도 충분히 잘하고 있어. 서두르지 않아도 괜찮아 🌙", "든든한 하루가 될 거야. 작은 일 하나만 해내도 잘한 거야 🌿", "마음 가는 대로 한 걸음씩 가면 돼. 도리가 곁에 있을게 🤍"],
  소길: ["잔잔하지만 따뜻한 날이야. 나를 위한 작은 쉼표를 하나 찍어 봐 ☕", "크게 애쓰지 않아도 괜찮은 날이야. 지금 모습 그대로 충분해 🌱", "천천히 가도 도착해. 오늘은 내 속도를 믿어 보자 🐢"],
  "쉬어가는 날": ["오늘은 쉬어 가는 날이야. 잘 먹고 잘 쉬는 것만으로도 충분해 🫶", "힘을 빼도 괜찮은 날이야. 따뜻한 차 한 잔으로 마음을 달래 봐 🍵", "하루쯤 느리게 가도 괜찮아. 내일의 나를 위해 오늘은 충전하자 🔋"],
};

export function gradeOf(luck: number): LuckGrade {
  return luck >= 90 ? "대길" : luck >= 80 ? "길" : luck >= 70 ? "소길" : "쉬어가는 날";
}

function hashOf(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface DailyLine {
  god: TenGod;
  /** 한마디 본문 (필요하면 합/충에 따른 한 줄이 이어져요) */
  line: string;
  /** 오늘의 작은 실천 */
  tip: string;
  /** 오늘 조심할 것 (겁주지 않는 한 줄) */
  caution: string;
  /** 오늘 일진 (예: 丙午(병오)) */
  ganzhi: string;
  /** 오늘의 행운 지수 (55~98) */
  luck: number;
  grade: LuckGrade;
  /** 따뜻한 응원 한 줄 */
  cheer: string;
  /** 새 한마디: 점수 → 오늘 오행 기운과 이유 → 때를 정한 행동 (홈 카드에서 이걸 보여 줘요) */
  statement: TodayStatement;
}

const ACTION_TIMES = ["아침에", "오후에", "저녁에"] as const;

/** "YYYY-MM-DD" 로 날마다 달라지는 0~2 번호. 같은 날엔 항상 같아요. */
export function variantOf(dayKey: string): number {
  let h = 0;
  for (let i = 0; i < dayKey.length; i++) h = (h * 31 + dayKey.charCodeAt(i)) >>> 0;
  return h % 3;
}

/** 이 십성의 오늘 실천 문장 번호. 어제 같은 십성에서 나온 번호와는 항상 다르게 해요. */
export function tipIndexOf(dayKey: string, god: TenGod): number {
  const pick = (key: string) => hashOf(`${key}|tip|${god}`) % TIPS_PER_GOD;
  const prev = pick(prevDayKey(dayKey));
  const today = pick(dayKey);
  return today === prev ? (today + 1) % TIPS_PER_GOD : today;
}

/** "YYYY-MM-DD" 의 전날 (달력 날짜 계산만 해요) */
function prevDayKey(dayKey: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!m) return dayKey;
  const t = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - 86_400_000);
  return t.toISOString().slice(0, 10);
}

export function dailyLine(facts: DailyFacts, dayKey: string): DailyLine {
  const god = facts.일간과의관계.십성;
  const base = LINES[god][variantOf(dayKey)];
  const extra = facts.일간합충?.includes("합") ? COMBINE_ADD : facts.일간합충?.includes("충") ? CLASH_ADD : "";
  const move = facts.일간합충?.includes("합") ? 6 : facts.일간합충?.includes("충") ? -4 : 0;
  const wobble = (hashOf(`${dayKey}|${facts.오늘일진}|${god}`) % 9) - 4; // -4 ~ +4, 같은 날엔 같은 값
  const luck = Math.max(55, Math.min(98, BASE_LUCK[god] + move + wobble));
  const grade = gradeOf(luck);
  const cheer = CHEERS[grade][hashOf(`${dayKey}|cheer`) % 3];
  const tip = `오늘의 작은 실천: ${fillTip(TIP_POOL[god][tipIndexOf(dayKey, god)][1], luck, colorOfGanzhi(facts.오늘일진))}`;
  const caution = CAUTIONS[god][hashOf(`${dayKey}|caution|${god}`) % 3];
  const line = extra ? `${base} ${extra}` : base;
  const el = todayElement(facts.오늘일진);
  const todo = tip.replace(/^오늘의 작은 실천:\s*/, "");
  const statement: TodayStatement = {
    intro: `오늘의 행운은 ${luck}점이야.`,
    element: el ? { label: `${el.name}(${el.hanja}) 기운`, color: el.color } : null,
    rest: el ? `이 강해. ${line}` : line,
    action: `${ACTION_TIMES[hashOf(`${dayKey}|time|${god}`) % ACTION_TIMES.length]} ‘${todo}’ 한번 해 봐!`,
  };
  return { god, line, tip, caution, ganzhi: facts.오늘일진, luck, grade, cheer, statement };
}

export const DAILY_GODS = Object.keys(LINES) as TenGod[];
export const DAILY_LINE_COUNT = 3;
