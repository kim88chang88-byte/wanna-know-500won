/*
 * 랜딩 화면의 카드 데이터입니다. (수달 도사 '도리' 테마 — DESIGN.md 참고)
 * Tailwind 는 소스에 "완성된 클래스 문자열"이 있어야 스타일을 만들어 주므로,
 * 색상 클래스를 조립하지 않고 항목마다 통째로 적어 두었어요.
 *
 * fortune 값은 서버가 주제(성공운·재물운…)를 알아보는 데 쓰여요. (lib/ai/reading.ts 의 TOPIC_LABEL 과 맞춰요)
 */

export const FREE_PRICE_LABEL = "오늘의 무료 풀이";

export interface MachineCard {
  key: string;
  /** imageManifest.json 의 이미지 키 */
  image: string;
  emoji: string;
  /** 카드 맨 위 작은 배지 */
  badge: string;
  name: string;
  /** 모달에 표시되는 운 이름 (서버가 주제를 알아보는 글자가 들어 있어야 해요) */
  fortune: string;
  desc: string;
  /** 카드에 보이는 짧은 한 줄 */
  short: string;
  /** 카드를 누르면 그 운을 맡은 친구가 건네는 말 */
  voice: string;
  /** 말 거는 친구 (말풍선 창 제목에 써요) */
  friend: string;
  /** 오른쪽 위 작은 표시 */
  tag: string;
  best: boolean;
  /** 카드 모서리에 붙는 스티커 문구 (없으면 null) */
  sticker: string | null;
  card: string;
  badgeClass: string;
  tagClass: string;
  button: string;
  imageBox: string;
  titleClass: string;
  divider: string;
  /** 카드 모서리의 은은한 색 번짐 */
  blob: string;
  /** 프리미엄 풀이로 여는 카드면 true (상대방 정보를 따로 받는 궁합 등) */
  premium?: boolean;
  /** 카드 위쪽 작은 안내 (없으면 표시하지 않아요) */
  chip?: string;
  /** 따로 값을 받는 카드의 가격 표시 (없으면 일반 뽑기) */
  price?: string;
}

/** 6대 운명의 자판기 */
export const MACHINES: readonly MachineCard[] = [
  {
    key: "machine-study",
    image: "machineStudy",
    emoji: "🎍",
    badge: "2027 신년운",
    name: "2027 신년운",
    fortune: "2027 신년운",
    desc: "붉은 양의 해, 2027년 한 해의 흐름과 새해에 챙기면 좋은 한마디",
    short: "붉은 양의 해, 1년 흐름 미리 보기",
    voice: "새해 물길을 미리 봐 둘까? 1년 동안 챙기면 좋은 것들을 한 장에 정리해 줄게.",
    friend: "도리",
    tag: "매일 첫 1회 무료",
    best: false,
    sticker: "NEW",
    card: "bg-gradient-to-b from-blue-50/70 via-white to-white border border-blue-200 shadow-sm",
    badgeClass: "bg-blue-100 text-blue-800 border border-blue-200/80",
    tagClass: "text-blue-700 bg-blue-50 border border-blue-200",
    button: "bg-gradient-to-r from-blue-400 to-indigo-400 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-blue-50/80 to-indigo-50/40 border-blue-100",
    titleClass: "text-gray-900",
    divider: "border-blue-100",
    blob: "bg-indigo-200",
  },
  {
    key: "machine-success",
    image: "machineSuccess",
    emoji: "💧",
    badge: "성공운",
    name: "성공운",
    fortune: "성공운",
    desc: "승진·이직·합격을 뚫는 물길",
    short: "승진·이직·합격, 막힌 길 뚫기",
    voice: "요즘 일이 좀 막혀 있지? 어디로 힘을 쓰면 길이 트이는지 내가 봐 줄게.",
    friend: "용",
    tag: "매일 첫 1회 무료",
    best: false,
    sticker: null,
    card: "bg-gradient-to-b from-amber-50/70 via-white to-white border border-amber-200 shadow-sm",
    badgeClass: "bg-amber-100 text-amber-800 border border-amber-200/80",
    tagClass: "text-amber-700 bg-amber-50 border border-amber-200",
    button: "bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-amber-50/80 to-orange-50/40 border-amber-100",
    titleClass: "text-gray-900",
    divider: "border-amber-100",
    blob: "bg-amber-200",
  },
  {
    key: "machine-compat",
    image: "machineMarriage",
    emoji: "💞",
    badge: "둘의 궁합",
    name: "둘의 궁합",
    fortune: "둘의 궁합",
    desc: "둘의 사주를 겹쳐 보고 잘 맞는 점과 조심할 점을 알려줘",
    short: "둘이 잘 맞는 점, 조심할 점",
    voice: "궁금한 사람이 있구나? 둘의 사주를 겹쳐서 잘 맞는 점이랑 조심할 점을 알려 줄게.",
    friend: "도리와 보름이",
    tag: "매일 첫 1회 무료",
    best: false,
    sticker: null,
    card: "bg-gradient-to-b from-fuchsia-50/70 via-white to-white border border-fuchsia-200 shadow-sm",
    badgeClass: "bg-fuchsia-100 text-fuchsia-800 border border-fuchsia-200/80",
    tagClass: "text-fuchsia-700 bg-fuchsia-50 border border-fuchsia-200",
    button: "bg-gradient-to-r from-fuchsia-400 to-pink-400 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-fuchsia-50/80 to-pink-50/40 border-fuchsia-100",
    titleClass: "text-gray-900",
    divider: "border-fuchsia-100",
    blob: "bg-fuchsia-200",
    premium: true,
    chip: "1,000원",
    price: "1,000원",
  },
  {
    key: "machine-money",
    image: "machineMoney",
    emoji: "🪙",
    badge: "재물운",
    name: "재물운",
    fortune: "재물운",
    desc: "통장에 차곡차곡 쌓이는 금전 행운과 돈 모이는 타이밍",
    short: "돈이 모이는 타이밍",
    voice: "통장이 왜 늘 가벼운지 궁금해? 돈이 들어오는 때와 새는 구멍을 같이 찾아보자.",
    friend: "토끼",
    tag: "매일 첫 1회 무료",
    best: false,
    sticker: null,
    card: "bg-gradient-to-b from-pink-50/70 via-white to-white border border-pink-200 shadow-sm",
    badgeClass: "bg-pink-100 text-pink-700 border border-pink-200/80",
    tagClass: "text-pink-700 bg-pink-50 border border-pink-200",
    button: "bg-gradient-to-r from-pink-400 to-rose-400 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-pink-50/80 to-rose-50/40 border-pink-100",
    titleClass: "text-gray-900",
    divider: "border-pink-100",
    blob: "bg-pink-200",
  },
  {
    key: "machine-love",
    image: "machineLove",
    emoji: "🌙",
    badge: "연애·결혼운",
    name: "연애·결혼운",
    fortune: "연애·결혼운",
    desc: "설레는 썸부터 결혼까지, 인연이 오는 시기와 흐름을 짚어줘",
    short: "썸부터 결혼까지, 인연의 시기",
    voice: "설레는 사람 있어, 아니면 기다리는 중이야? 인연이 다가오는 흐름을 짚어 줄게.",
    friend: "판다 커플",
    tag: "매일 첫 1회 무료",
    best: true,
    sticker: null,
    card: "bg-gradient-to-b from-hanok-sand via-white to-white border-2 border-hanok-line shadow-md",
    badgeClass: "bg-hanok-sand0 text-white shadow-sm",
    tagClass: "text-hanok-brown bg-hanok-sand border border-hanok-line",
    button: "bg-gradient-to-r from-hanok-brown to-fuchsia-500 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-hanok-sand to-fuchsia-50/50 border-hanok-line",
    titleClass: "text-hanok-brown",
    divider: "border-hanok-line",
    blob: "bg-hanok-line",
  },
  {
    key: "machine-health",
    image: "machineHealth",
    emoji: "🌿",
    badge: "건강운",
    name: "건강운",
    fortune: "건강운",
    desc: "몸과 마음을 가볍게 챙겨 주는 오늘의 컨디션 한마디",
    short: "몸과 마음 컨디션 체크",
    voice: "요즘 몸이 좀 무거웠지? 무리하지 않고 컨디션 챙기는 법을 알려 줄게.",
    friend: "여우",
    tag: "매일 첫 1회 무료",
    best: false,
    sticker: null,
    card: "bg-gradient-to-b from-emerald-50/70 via-white to-white border border-emerald-200 shadow-sm",
    badgeClass: "bg-emerald-100 text-emerald-800 border border-emerald-200/80",
    tagClass: "text-emerald-700 bg-emerald-50 border border-emerald-200",
    button: "bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105",
    imageBox: "bg-gradient-to-b from-emerald-50/80 to-teal-50/40 border-emerald-100",
    titleClass: "text-gray-900",
    divider: "border-emerald-100",
    blob: "bg-emerald-200",
  },
];

export interface PremiumCard {
  key: string;
  image: string;
  emoji: string;
  fortune: string;
  /** 카드 위쪽 작은 태그 */
  tag: string;
  tagClass: string;
  title: string;
  desc: string;
  card: string;
  imageBox: string;
  button: string;
  /** 오른쪽 위에 걸치는 리본 (없으면 null) */
  ribbon: string | null;
  priceClass: string;
  divider: string;
}

/** 조약돌 19개 프리미엄 종합 사주 (하나만 판매해요) */
export const PREMIUM_CARDS: readonly PremiumCard[] = [
  {
    key: "premium-all",
    image: "premiumMain",
    emoji: "🦦",
    fortune: "프리미엄 종합 사주",
    tag: "👑 종합 사주",
    tagClass: "bg-amber-100 text-amber-900 border border-amber-200",
    title: "프리미엄 종합 사주",
    desc: "당신의 고민에 대한 결론으로 문을 열고,\n타고난 결에서 올해의 흐름까지 이어 씁니다.",
    card: "border-2 border-amber-300 shadow-md",
    imageBox: "bg-white border-amber-300 ring-2 ring-amber-100 ring-offset-2 ring-offset-white",
    button: "bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-105",
    ribbon: null,
    priceClass: "text-amber-800",
    divider: "border-amber-100",
  },
];

export interface SampleQuotePart {
  text: string;
  strong?: boolean;
}

export interface SampleCapsule {
  key: string;
  tag: string;
  tagClass: string;
  border: string;
  parts: readonly SampleQuotePart[];
}

/**
 * 풀이 분위기를 보여주는 "예시 문구"입니다.
 * 원본 시안에는 실존 인물처럼 보이는 이름·나이·지역·적중률과 "실시간 뽑힘" 표시가 붙어 있었는데,
 * 실제 이용자 기록이 아니므로 모두 빼고 "예시"로만 표시합니다.
 */
export const SAMPLE_CAPSULES: readonly SampleCapsule[] = [
  {
    key: "sample-love",
    tag: "🌙 연애운",
    tagClass: "bg-hanok-sand0 text-white",
    border: "border-hanok-line",
    parts: [
      { text: "“달빛이 수면 위로 맑게 부서지듯, 이번 주말엔 좋아하는 사람이 " },
      { text: "'같이 산책할래?'", strong: true },
      { text: " 하고 먼저 연락할지도 몰라. 하늘빛 옷이 행운 아이템!”" },
    ],
  },
  {
    key: "sample-career",
    tag: "💧 성공운",
    tagClass: "bg-amber-100 text-amber-800",
    border: "border-amber-200",
    parts: [
      { text: "“새로운 물길이 슬쩍 열려 있어. 미뤄 둔 지원서, 오늘은 한 줄만 써봐. " },
      { text: "500원짜리 작은 용기!", strong: true },
      { text: "”" },
    ],
  },
  {
    key: "sample-health",
    tag: "🌿 건강운",
    tagClass: "bg-emerald-100 text-emerald-800",
    border: "border-emerald-200",
    parts: [
      {
        text: "“어깨에 얹힌 짐이 무거웠지? 오늘 밤은 따뜻한 물 한 잔 마시고 옹달샘처럼 맑게 푹 자도 괜찮아. 내일은 몸도 마음도 한결 가벼울 거야.”",
      },
    ],
  },
];
