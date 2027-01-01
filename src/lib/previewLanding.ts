/*
 * 인스타 링크 스티커 등으로 들어오는 '미리보기 랜딩'(/preview)의 주제 규칙.
 * 주소의 ?topic= 값으로 게시물 주제와 랜딩 문구를 맞춰요. 허용 목록에 없는 값은 기본(general)으로 봐요.
 * 유입 경로는 같은 주소에 붙인 ?utm_source= 로 구분하고, 기존 방문 기록(visit_attr)이 처음 온 경로로 남겨요.
 */
import { FREE_DAILY_LINE } from "@/lib/freeRules";
import type { ConcernRoomKey } from "@/lib/concernRooms";
import { BRANCHES, STEMS, type Element } from "@/lib/saju/constants";
import type { SajuChart } from "@/lib/saju/types";
import { ZODIAC_YEAR, ZODIACS, type ZodiacInfo } from "@/lib/zodiac";

export const PREVIEW_TOPICS = ["general", "love", "work", "money", "health", "study"] as const;
export type PreviewTopic = (typeof PREVIEW_TOPICS)[number];

export interface PreviewTopicInfo {
  key: PreviewTopic;
  /** 랜딩 제목에 쓰는 이름 (게시물 주제와 같게) */
  label: string;
  headline: string;
  /** 500원 뽑기 카드(홈의 ?pick= 값) */
  machine: string;
  /** 상담실에서 이어 갈 고민방. 맞는 방이 없으면 null */
  concern: ConcernRoomKey | null;
}

export const PREVIEW_TOPIC_INFO: Record<PreviewTopic, PreviewTopicInfo> = {
  general: { key: "general", label: "오늘의 운세", headline: "오늘 나한테 좋은 일 있을까?", machine: "machine-success", concern: null },
  love: { key: "love", label: "연애운", headline: "오늘 내 연애운은 어떨까?", machine: "machine-love", concern: "love" },
  work: { key: "work", label: "이직·성공운", headline: "오늘 내 이직운은 어떨까?", machine: "machine-success", concern: "work" },
  money: { key: "money", label: "재물운", headline: "오늘 돈 들어올 일 있을까?", machine: "machine-money", concern: "money" },
  health: { key: "health", label: "건강운", headline: "오늘 내 컨디션은 어떨까?", machine: "machine-health", concern: null },
  study: { key: "study", label: "학업운", headline: "오늘 공부운은 어떨까?", machine: "machine-study", concern: null },
};

/** 게시물 쪽에서 쓰기 쉬운 별칭도 받아요. (이직→work, 연애→love 등) */
const ALIASES: Record<string, PreviewTopic> = {
  job: "work",
  career: "work",
  success: "work",
  jobchange: "work",
  이직: "work",
  이직운: "work",
  성공운: "work",
  연애: "love",
  연애운: "love",
  재물: "money",
  재물운: "money",
  돈: "money",
  건강: "health",
  건강운: "health",
  학업: "study",
  학업운: "study",
};

export function parsePreviewTopic(v: unknown): PreviewTopic {
  if (typeof v !== "string") return "general";
  const s = v.trim().toLowerCase();
  if ((PREVIEW_TOPICS as readonly string[]).includes(s)) return s as PreviewTopic;
  const own = (k: string): PreviewTopic | undefined => (Object.prototype.hasOwnProperty.call(ALIASES, k) ? ALIASES[k] : undefined);
  return own(s) ?? own(v.trim()) ?? "general";
}

/** utm_source 에 영어로 적은 띠 이름 별칭 (sheep→양 등). 정확히 한 토막이 같을 때만 읽어요. */
const ZODIAC_UTM_ALIASES: Record<string, string> = { mouse: "rat", cow: "ox", bull: "ox", chicken: "rooster", boar: "pig", sheep: "goat", ram: "goat" };

/**
 * 스토리·프로필 링크의 utm_source(예: ig_story_monkey_0101)에서 띠를 읽어요.
 * 글자·숫자 덩어리로 나눠서 띠 이름과 정확히 같은 덩어리만 인정하고(box 안의 ox 같은 건 안 읽어요),
 * "원숭이띠" 같은 한글 표기도 받아요. 읽을 수 없거나 띠가 둘 이상 섞여 있으면 null → 기존 문구를 그대로 써요.
 */
export function zodiacFromUtm(utm: unknown): ZodiacInfo | null {
  if (typeof utm !== "string") return null;
  const tokens = utm.toLowerCase().split(/[^a-z가-힣]+/).filter(Boolean);
  const found = new Set<ZodiacInfo>();
  for (const t of tokens) {
    const slug = ZODIAC_UTM_ALIASES[t] ?? t;
    const z = ZODIACS.find((x) => x.slug === slug || `${x.name}띠` === t);
    if (z) found.add(z);
  }
  return found.size === 1 ? [...found][0] : null;
}

/** 띠 링크로 들어온 사람에게 보여 줄 첫 화면 제목. (예: 2027년 원숭이띠, 네 흐름은 어때?) */
export function zodiacHeadline(z: ZodiacInfo): string {
  return `${ZODIAC_YEAR}년 ${z.name}띠, 네 흐름은 어때?`;
}

/** 로그인이 필요한 다음 단계 안내 (결과 화면에서 미리 보여 줘요) */
export const PREVIEW_LOGIN_NOTE = `500원 뽑기와 도유 상담실(${FREE_DAILY_LINE})은 카카오·구글 로그인이 필요해. 로그인은 10초면 끝나.`;

/** 랜딩 → 홈 뽑기 카드. 홈이 ?pick= 을 읽어 그 카드로 내려가요. */
export const drawHref = (topic: PreviewTopic): string => `/?pick=${PREVIEW_TOPIC_INFO[topic].machine}`;

const ELEMENT_LABEL: Record<Element, { name: string; hanja: string; vibe: string }> = {
  wood: { name: "나무", hanja: "木", vibe: "쑥쑥 자라는 나무 기운" },
  fire: { name: "불", hanja: "火", vibe: "환하게 타오르는 불 기운" },
  earth: { name: "흙", hanja: "土", vibe: "듬직하게 받쳐 주는 흙 기운" },
  metal: { name: "쇠", hanja: "金", vibe: "단단하고 또렷한 쇠 기운" },
  water: { name: "물", hanja: "水", vibe: "유연하게 흐르는 물 기운" },
};

export interface BirthTraits {
  /** 태어난 해의 띠 (예: 용) */
  animal: string;
  /** 타고난 기운(일간의 오행) 이름과 한자 (예: 나무, 木) */
  element: string;
  elementHanja: string;
  /** 타고난 기운을 한 구절로 (예: 쑥쑥 자라는 나무 기운) */
  vibe: string;
}

/** 결과 화면에 보여 줄 띠·오행. 띠는 연주, 오행은 일간 기준이에요. 모르는 글자면 null */
export function birthTraits(chart: Pick<SajuChart, "year" | "day">): BirthTraits | null {
  const bi = BRANCHES.findIndex((b) => b.hanja === chart.year.branch);
  const stem = STEMS.find((x) => x.hanja === chart.day.stem);
  if (bi < 0 || !stem) return null;
  const el = ELEMENT_LABEL[stem.element];
  return { animal: ZODIACS[bi]?.name ?? "", element: el.name, elementHanja: el.hanja, vibe: el.vibe };
}

export interface TodayElement {
  name: string;
  hanja: string;
  /** 강조 글자색 (오행별) */
  color: string;
}

const ELEMENT_COLOR: Record<Element, string> = { wood: "#2f9a52", fire: "#e0562a", earth: "#b8801a", metal: "#6a7a96", water: "#2a6ad6" };

/** 오늘 일진(예: 戊寅)의 천간 오행으로 '오늘은 ○ 기운이 강해' 를 만들어요. 모르는 글자면 null */
export function todayElement(ganzhi: string): TodayElement | null {
  const stemChar = (ganzhi.match(/[\u4e00-\u9fff]/g) ?? [])[0];
  const stem = STEMS.find((x) => x.hanja === stemChar);
  if (!stem) return null;
  const el = ELEMENT_LABEL[stem.element];
  return { name: el.name, hanja: el.hanja, color: ELEMENT_COLOR[stem.element] };
}

/** 미리보기 주제 → 오늘 점수 카드의 주제와 화면에서 부르는 이름. 학업·띠 운세는 성공운 점수를 써요. */
export const PREVIEW_TODAY: Record<PreviewTopic, { topic: "success" | "money" | "love" | "health"; name: string }> = {
  general: { topic: "success", name: "운세" },
  work: { topic: "success", name: "성공운" },
  study: { topic: "success", name: "학업운" },
  love: { topic: "love", name: "연애운" },
  money: { topic: "money", name: "재물운" },
  health: { topic: "health", name: "건강운" },
};
