import { buildDailyFacts, kstToday, type TenGod } from "@/lib/ai/dailyFacts";
import { todayElement } from "@/lib/previewLanding";
import type { Gender, SajuChart } from "@/lib/saju/types";

/*
 * 500원 풀이 맨 위의 "오늘의 ○○운" 카드. AI 를 부르지 않고 오늘 일진과 내 일간의 관계(십성)로 계산해요.
 * 그래서 같은 사람·같은 날·같은 주제면 늘 같고, 날이 바뀌면 달라져요. "지난번보다 올랐어" 비교도 같은 규칙으로 다시 계산해요.
 * 겁주는 말, 병·투자에 대한 단정은 쓰지 않아요.
 */

export type TodayTopic = "success" | "money" | "love" | "health";

/** 화면의 운세 이름에서 오늘 카드가 있는 주제를 골라요. 신년운·궁합처럼 하루 단위가 아닌 것은 null. */
export function todayTopicOf(fortune: string): TodayTopic | null {
  if (/궁합|신년/.test(fortune)) return null;
  if (fortune.includes("성공운")) return "success";
  if (fortune.includes("재물운")) return "money";
  if (/연애|결혼/.test(fortune)) return "love";
  if (fortune.includes("건강운")) return "health";
  return null;
}

export const TODAY_TOPIC_NAME: Record<TodayTopic, string> = { success: "성공운", money: "재물운", love: "연애운", health: "건강운" };
export const TODAY_SCORE_NAME: Record<TodayTopic, string> = { success: "성공 점수", money: "재물 점수", love: "연애 점수", health: "컨디션 점수" };

/** [키워드, 이유, 조심 1, 조심 2, 할 일 1, 할 일 2] */
type Cell = readonly [string, string, string, string, string, string];

const TEXT: Record<TodayTopic, Record<TenGod, Cell>> = {
  money: {
    비견: ["내 몫 챙기기", "내 페이스가 또렷한 날이라 돈도 내 기준대로 쓰기 좋아", "남 따라 사는 물건은 한 번 더 생각하기", "나눠 내는 돈은 흐리게 넘기지 않기", "이번 주에 꼭 쓸 돈 한 줄로 적어 보기", "자주 빠져나가는 구독 하나 확인하기"],
    겁재: ["지출 단속", "나누는 기운이 센 날이라 지갑이 평소보다 쉽게 열려", "기분 좋다고 한꺼번에 쓰거나 대신 내지 않기", "빌려주는 일은 오늘 바로 답하지 않기", "나가기 전에 오늘 쓸 돈만 먼저 정해 두기", "장바구니는 하루 묵혔다가 결제하기"],
    식신: ["즐기는 소비", "여유와 먹을 복이 도는 날이라 작은 즐거움이 만족스러워", "배달과 간식이 겹치지 않게 하기", "편하다고 결제를 흘려보내지 않기", "나에게 주는 작은 선물 하나 예산 안에서 고르기", "냉장고 속 재료로 한 끼 해결하기"],
    상관: ["아이디어 점검", "머리가 잘 도는 날이라 새는 돈을 찾는 눈이 밝아", "솔깃한 말에 바로 결제하지 않기", "불만 섞인 충동구매 조심하기", "지난달 결제 내역에서 아까운 것 하나 찾기", "안 쓰는 물건 하나 중고로 내놓을 준비하기"],
    편재: ["뜻밖의 기회", "움직임이 많은 날이라 돈이 들어오고 나가는 것도 빨라", "큰 금액은 오늘 안에 정하지 않기", "이벤트·한정 문구에 서두르지 않기", "적립금과 쿠폰 남은 것 챙겨 쓰기", "미뤄 둔 정산이나 받을 돈 한 건 확인하기"],
    정재: ["차곡차곡", "꼼꼼하게 모으는 기운이라 챙긴 만큼 남는 날이야", "너무 아끼다 꼭 필요한 것까지 미루지 않기", "작은 지출에 마음을 다 쓰지 않기", "적은 돈이라도 따로 옮겨 두기", "영수증 보며 이번 주 지출 합쳐 보기"],
    편관: ["급한 지출 대비", "할 일이 몰리는 날이라 급하게 쓰는 돈이 생기기 쉬워", "바쁘다고 비싼 선택으로 때우지 않기", "압박 섞인 제안에는 바로 답하지 않기", "납부 기한 있는 것 먼저 처리하기", "비상금 칸이 있는지 확인하기"],
    정관: ["약속한 돈", "질서가 잡히는 날이라 정해 둔 계획대로 가면 든든해", "체면 때문에 더 내지 않기", "규칙 밖 지출은 하루 미루기", "자동이체 날짜와 잔액 맞춰 보기", "갚기로 한 돈 있으면 먼저 정리하기"],
    편인: ["생각 정리", "혼자 궁리하기 좋은 날이라 돈 계획을 다시 그려 보기 좋아", "강의·정보성 결제는 끝까지 볼 것만 고르기", "걱정만 하다 확인을 미루지 않기", "갖고 싶은 것과 필요한 것 두 칸으로 나눠 적기", "다음 달 큰 지출 하나 미리 떠올려 보기"],
    정인: ["든든한 도움", "도움과 정보가 들어오는 날이라 챙길 혜택이 보이기 쉬워", "남의 말만 믿고 정하지 않기", "편안함에 기대 지출을 늘리지 않기", "놓친 환급이나 혜택 하나 찾아보기", "돈 잘 모으는 사람에게 한 가지 물어보기"],
  },
  success: {
    비견: ["내 방식", "내 힘이 또렷한 날이라 스스로 정한 일이 잘 밀려", "혼자 다 끌어안지 않기", "동료와 속도 비교하지 않기", "오늘 끝낼 일 하나를 내가 정해 두기", "내가 잘하는 방식으로 한 가지 처리하기"],
    겁재: ["선의의 경쟁", "승부욕이 올라오는 날이라 움직일 힘이 생겨", "이기려다 말이 세지지 않기", "남의 일까지 떠맡지 않기", "미루던 지원·신청 하나 시작하기", "함께할 사람 한 명에게 먼저 말 걸기"],
    식신: ["꾸준한 성과", "여유 있게 실력이 나오는 날이라 손에 익은 일이 빛나", "편하다고 마감을 뒤로 밀지 않기", "완성 전에 쉬어 버리지 않기", "결과물 하나를 눈에 보이게 만들기", "작은 성과를 기록으로 남기기"],
    상관: ["돋보이는 표현", "아이디어와 말솜씨가 살아나 의견이 잘 드러나", "윗사람 앞에서 말끝은 부드럽게", "불만은 바로 보내지 않고 다시 읽기", "떠오른 개선안 하나 메모해 제안하기", "발표나 소개 문장 한 번 다듬기"],
    편재: ["넓은 무대", "밖으로 뻗는 기운이라 새 기회가 눈에 들어오기 쉬워", "일을 벌이기만 하고 닫지 않는 것 조심", "확답은 일정부터 보고 하기", "관심 가는 공고나 모집 하나 저장하기", "오랜만인 연락처에 안부 보내기"],
    정재: ["실속 챙기기", "차분하게 쌓는 날이라 꼼꼼함이 점수가 돼", "완벽히 하려다 늦지 않기", "작은 실수에 오래 머물지 않기", "보내기 전에 숫자와 날짜 다시 보기", "해야 할 일 목록을 세 개로 줄이기"],
    편관: ["밀어붙이기", "긴장감이 도는 날이라 미룬 일을 끝내는 힘이 생겨", "몰아서 하다 지치지 않기", "급한 부탁을 다 받지 않기", "제일 부담스러운 일을 20분만 먼저 하기", "마감 있는 일부터 순서 정하기"],
    정관: ["인정받는 날", "질서와 신뢰의 기운이라 책임 있게 한 일이 눈에 띄어", "남 눈치에 의견을 삼키지 않기", "절차를 건너뛰지 않기", "약속한 것 하나를 시간 전에 전하기", "한 일을 짧게 정리해 공유하기"],
    편인: ["방향 잡기", "생각이 깊어지는 날이라 다음 수를 고르기 좋아", "고민만 하다 시작을 놓치지 않기", "혼자 결론 내리지 않기", "올해 안에 하고 싶은 것 세 줄 쓰기", "참고할 사례 하나 찾아 읽기"],
    정인: ["배움과 도움", "도와주는 기운이 붙어 배우고 묻기에 좋아", "기다리기만 하지 않기", "알아듣는 척 넘어가지 않기", "막힌 것 하나를 아는 사람에게 묻기", "자격·공부 일정 한 칸 정하기"],
  },
  love: {
    비견: ["친구처럼", "편하고 솔직한 기운이라 친구 같은 대화가 잘 통해", "내 고집만 세우지 않기", "답장 속도로 마음 재지 않기", "가볍게 안부 한 줄 먼저 보내기", "같이 할 수 있는 작은 일 제안하기"],
    겁재: ["질투 주의", "마음이 앞서는 날이라 서운함도 빨리 올라와", "넘겨짚어 따지지 않기", "다른 사람 관계와 비교하지 않기", "서운한 말은 10분 두었다 보내기", "고마운 점 하나를 말로 전하기"],
    식신: ["함께 웃기", "편안하고 다정한 기운이라 맛있는 시간이 가까워지게 해", "편하다고 연락을 미루지 않기", "내 얘기만 길게 하지 않기", "좋아하는 간식이나 사진 하나 나누기", "다음에 갈 맛집 하나 같이 정하기"],
    상관: ["말 조심", "표현이 풍성한 날이라 매력도 말실수도 커져", "농담이 상처가 되지 않게 끝은 따뜻하게", "지난 일을 다시 꺼내지 않기", "칭찬 한마디를 구체적으로 건네기", "보내기 전에 한 번 소리 내어 읽기"],
    편재: ["새로운 만남", "활발한 기운이라 밖에서 인연이 스치기 쉬워", "이 사람 저 사람 말이 섞이지 않게 하기", "분위기에 휩쓸려 약속하지 않기", "평소 안 가던 곳에 한 번 들러 보기", "모임이나 초대에 가볍게 응해 보기"],
    정재: ["차근차근", "성실한 마음이 잘 전해지는 날이야", "계산하는 말투가 되지 않기", "한 번에 결론을 바라지 않기", "약속 날짜를 구체적으로 잡기", "상대가 말했던 것 하나 기억해 챙기기"],
    편관: ["설렘과 긴장", "끌림이 강한 날이라 가슴이 먼저 반응해", "센 말로 마음을 시험하지 않기", "바쁜 티를 차갑게 내지 않기", "보고 싶다는 말을 짧게 전하기", "피곤하면 솔직히 말하고 약속 옮기기"],
    정관: ["믿음 쌓기", "단정한 기운이라 진지한 이야기가 잘 받아들여져", "옳고 그름부터 따지지 않기", "남 눈 때문에 마음을 숨기지 않기", "약속 시간을 먼저 지키기", "앞으로 하고 싶은 것 하나 얘기하기"],
    편인: ["혼자만의 생각", "생각이 많아지는 날이라 오해가 자라기 쉬워", "답 없는 시간을 나쁘게 해석하지 않기", "돌려 말하지 않기", "궁금한 건 짧게 직접 묻기", "내 마음을 메모로 먼저 정리하기"],
    정인: ["기대도 좋은 날", "챙겨 주고 받는 기운이라 다정함이 통해", "받기만 기다리지 않기", "가족 얘기로 선을 넘지 않기", "요즘 어떤지 천천히 물어봐 주기", "따뜻한 말 한 줄 남기기"],
  },
  health: {
    비견: ["내 리듬", "기운이 고른 날이라 평소 루틴을 지키기 좋아", "남의 운동량 따라 하지 않기", "괜찮다고 쉬는 시간을 건너뛰지 않기", "내 속도로 20분 걷기", "자기 전 어깨와 목 풀기"],
    겁재: ["과속 주의", "에너지가 몰리는 날이라 무리하기 쉬워", "한 번에 몰아서 운동하지 않기", "늦은 약속은 적당히 끊기", "몸 풀고 나서 움직이기", "물 한 잔을 먼저 챙기기"],
    식신: ["잘 먹고 쉬기", "회복하는 기운이라 잘 먹고 쉬면 몸이 반겨", "야식과 과식은 살짝 줄이기", "앉은 채로 오래 있지 않기", "따뜻한 한 끼 천천히 먹기", "식사 뒤 10분 걷기"],
    상관: ["예민함", "감각이 예민해지는 날이라 작은 것도 크게 느껴져", "화면을 늦게까지 보지 않기", "카페인을 연달아 마시지 않기", "조용한 음악 한 곡 틀고 눈 쉬기", "창문 열고 깊게 숨 쉬기"],
    편재: ["활동 많음", "돌아다닐 일이 많은 날이라 발과 다리가 바빠", "끼니를 거르지 않기", "급히 뛰어다니지 않기", "편한 신발 신기", "집에 와서 다리 올리고 쉬기"],
    정재: ["규칙 지키기", "차분한 기운이라 정해진 시간에 먹고 자기 좋아", "일 챙기느라 잠을 줄이지 않기", "같은 자세를 오래 버티지 않기", "한 시간에 한 번 일어나기", "잠드는 시간 정해 두기"],
    편관: ["긴장 풀기", "압박이 몸에 쌓이기 쉬운 날이야", "어깨에 힘주고 버티지 않기", "아파도 참기만 하지 않기", "따뜻한 물로 씻고 일찍 눕기", "할 일 사이에 3분 스트레칭 넣기"],
    정관: ["바른 자세", "몸가짐이 단정해지는 날이라 습관 잡기 좋아", "참는 것을 당연하게 여기지 않기", "점심을 대충 넘기지 않기", "허리 펴고 앉기 알람 맞추기", "미룬 검진·예약 날짜 확인하기"],
    편인: ["머리 식히기", "생각이 많아져 머리가 무거워지기 쉬워", "누워서 걱정 이어 가지 않기", "불규칙하게 먹지 않기", "햇볕 10분 쬐기", "걱정거리를 종이에 옮겨 적기"],
    정인: ["충전", "채워지는 기운이라 푹 쉬면 회복이 잘 돼", "늘어져 하루를 다 보내지 않기", "낮잠을 길게 자지 않기", "가벼운 산책 뒤 일찍 쉬기", "좋아하는 차 한 잔 마시기"],
  },
};

/** 주제별 십성 점수. 낮은 날도 55 아래로는 가지 않아요. */
const BASE: Record<TodayTopic, Record<TenGod, number>> = {
  money: { 정재: 90, 편재: 86, 식신: 85, 정인: 80, 정관: 79, 상관: 77, 편인: 74, 비견: 73, 편관: 70, 겁재: 68 },
  success: { 정관: 90, 편관: 82, 정인: 87, 식신: 85, 편인: 76, 정재: 82, 편재: 80, 상관: 75, 비견: 79, 겁재: 72 },
  // 연애는 전통적으로 남자는 재성, 여자는 관성을 인연으로 봐요. 아래 값에 LOVE_BONUS 를 더해요.
  love: { 식신: 84, 정인: 81, 정재: 80, 정관: 80, 편재: 78, 편관: 76, 비견: 74, 편인: 71, 상관: 72, 겁재: 68 },
  health: { 식신: 90, 정인: 88, 비견: 82, 정재: 81, 정관: 79, 편재: 75, 편인: 73, 겁재: 71, 상관: 72, 편관: 68 },
};

const LOVE_BONUS: Record<Gender, Partial<Record<TenGod, number>>> = { male: { 정재: 9, 편재: 7 }, female: { 정관: 9, 편관: 7 } };

function hashOf(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface TopicToday {
  /** 예: 乙亥(을해) */
  ganzhi: string;
  score: number;
  keyword: string;
  reason: string;
  caution: string;
  todo: string;
}

/** dayKey 는 한국 날짜 "YYYY-MM-DD" */
export function topicToday(chart: SajuChart, gender: Gender | null, topic: TodayTopic, dayKey: string): TopicToday {
  const [year, month, day] = dayKey.split("-").map(Number);
  const facts = buildDailyFacts(chart, { year, month, day });
  const god = facts.일간과의관계.십성;
  const [keyword, reason, c1, c2, t1, t2] = TEXT[topic][god];
  // 같은 십성은 열흘마다 돌아와서, 돌아올 때마다 다른 문장이 나오게 열흘 단위로 번갈아 골라요.
  const turn = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000 / 10) % 2;
  const move = facts.일간합충?.includes("합") ? 5 : facts.일간합충?.includes("충") ? -4 : 0;
  // 성별을 모르는 화면(미리보기)에서는 연애운 가산점을 주지 않아요
  const bonus = topic === "love" && gender ? (LOVE_BONUS[gender][god] ?? 0) : 0;
  const wobble = (hashOf(`${dayKey}|${topic}|${chart.day.stem}${chart.day.branch}`) % 7) - 3;
  const score = Math.max(55, Math.min(98, BASE[topic][god] + bonus + move + wobble));
  return { ganzhi: facts.오늘일진, score, keyword, reason, caution: turn ? c2 : c1, todo: turn ? t2 : t1 };
}

export interface TodayStatement {
  /** "오늘의 성공운은 82점이야." */
  intro: string;
  /** 오늘 일진의 오행 ("불(火) 기운"). 알 수 없으면 null */
  element: { label: string; color: string } | null;
  /** 오행 뒤에 이어지는 말 ("이 강해 추진력이 빛나는 날이라 …") */
  rest: string;
  /** 구체 행동 한 문장 ("오후에 ‘…’ 한번 해 봐!") */
  action: string;
}

const ACTION_TIMES = ["아침에", "오후에", "저녁에"] as const;

/**
 * 도리 한마디의 문구 구조: 점수 → 오늘 오행 기운과 이유 → 때를 정한 구체 행동. 모두 반말이고 띠는 부르지 않아요.
 * 같은 사람·같은 날·같은 주제면 늘 같은 문장이 나와요. topicName 은 화면에서 부르는 이름("성공운", "학업운" 등).
 */
export function todayStatement(t: TopicToday, topicName: string, dayKey: string): TodayStatement {
  const el = todayElement(t.ganzhi);
  const reason = t.reason.replace(/[.!?]$/, "");
  const time = ACTION_TIMES[hashOf(`${dayKey}|${topicName}|${t.keyword}`) % ACTION_TIMES.length];
  return {
    intro: `오늘의 ${topicName}은 ${t.score}점이야.`,
    element: el ? { label: `${el.name}(${el.hanja}) 기운`, color: el.color } : null,
    rest: el ? `이 강해 ${reason}.` : `${reason}.`,
    action: `${time} ‘${t.todo}’ 한번 해 봐!`,
  };
}

export function todayKey(now: Date = new Date()): string {
  const d = kstToday(now);
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

export function dayLabel(dayKey: string): string {
  const [, m, d] = dayKey.split("-").map(Number);
  return `${m}월 ${d}일`;
}

export const TODAY_SEEN_KEY = "wanna500:topic-today:v1";
const MAX_PEOPLE = 40;

/**
 * 이 사람·이 주제를 지난번에 본 날짜를 돌려주고, 오늘 본 것으로 기록해요. (이 브라우저에만 남아요)
 * 저장 키는 생년월일을 그대로 쓰지 않고 섞은 숫자로만 남겨요. 같은 날 다시 뽑으면 "지난번"은 바뀌지 않아요.
 */
export function rememberDay(storage: Pick<Storage, "getItem" | "setItem"> | null, person: string, topic: TodayTopic, dayKey: string): string | null {
  if (!storage) return null;
  const id = `${topic}:${hashOf(person).toString(36)}`;
  let all: Record<string, { last: string; prev: string | null }> = {};
  try {
    const v = JSON.parse(storage.getItem(TODAY_SEEN_KEY) ?? "{}") as unknown;
    if (v && typeof v === "object") all = v as typeof all;
  } catch {
    /* 깨진 값은 처음부터 */
  }
  const old = all[id];
  const prev = !old ? null : old.last === dayKey ? old.prev : old.last;
  delete all[id];
  all[id] = { last: dayKey, prev };
  const keys = Object.keys(all);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_PEOPLE))) delete all[k];
  try {
    storage.setItem(TODAY_SEEN_KEY, JSON.stringify(all));
  } catch {
    /* 저장이 막혀도 카드는 보여요 */
  }
  return prev && /^\d{4}-\d{2}-\d{2}$/.test(prev) ? prev : null;
}
