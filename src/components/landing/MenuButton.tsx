"use client";

import HeaderMenu, { type MenuGroup } from "./HeaderMenu";
import { track } from "@/lib/track";
import { KAKAO_CHANNEL_URL } from "./KakaoChannelCard";
import { MACHINES, PREMIUM_CARDS } from "./data";

// 개발용 계산 화면(/saju)은 배포(production)에서는 메뉴에도, 주소로도 열리지 않아요.
const SHOW_DEV_LINKS = process.env.NODE_ENV === "development";

/** 메뉴에 붙는 작은 캐릭터: 판매대마다 정해진 동물 (책·상담실과 같은 그림). 얼굴 클로즈업 동그라미 + 파스텔 배경 */
const MENU_ANIMAL: Record<string, { img: string; bg: string }> = {
  "machine-study": { img: "friend-dori", bg: "#dcecff" },
  "machine-success": { img: "friend-dragon", bg: "#fde9b8" },
  "machine-compat": { img: "menu-pair", bg: "#fbdde6" },
  "machine-money": { img: "friend-rabbit", bg: "#e9e2f7" },
  "machine-love": { img: "friend-panda", bg: "#f6d6d6" },
  "machine-health": { img: "friend-fox", bg: "#fde0c4" },
  "premium-all": { img: "friend-dori-awakened", bg: "#e3dcf8" },
};
const animalImg = (key: string) => (MENU_ANIMAL[key] ? `/images/${MENU_ANIMAL[key].img}.webp` : undefined);
const animalBg = (key: string) => MENU_ANIMAL[key]?.bg;

const HOME_GROUP: MenuGroup = {
  items: [
    { href: "/", label: "처음으로", emoji: "🏠", image: "/images/dori-face.webp", bg: "#dcecff" },
    ...(SHOW_DEV_LINKS ? [{ href: "/saju", label: "사주 계산해보기 (개발용)" }] : []),
  ],
};

const POLICY_GROUP: MenuGroup = {
  items: [
    { href: "/terms", label: "이용약관" },
    { href: "/privacy", label: "개인정보처리방침" },
    { href: "/refund", label: "환불 안내" },
  ],
};

/** 도유사주에서 즐길 수 있는 자판기들. 누르면 그 자판기 카드로 스크롤해요. */
const MACHINE_GROUPS: readonly MenuGroup[] = [
  HOME_GROUP,
  {
    items: [
      { href: "/wallet", label: "내 지갑", emoji: "👛", image: "/images/coin-500.webp", bg: "#e8eefc" },
      { href: KAKAO_CHANNEL_URL, label: "카카오톡 채널 추가", emoji: "💬", bg: "#fee500", external: true, onSelect: () => { track("kakao_add"); track("kakao_add_menu"); } },
    ],
  },
  {
    heading: "🐾 6대 운세 카드 (매일 첫 1회 무료)",
    items: MACHINES.map((m) => ({ href: `#${m.key}`, label: m.name, emoji: m.emoji, image: animalImg(m.key), bg: animalBg(m.key) })),
  },
  {
    heading: "👑 프리미엄 심층 리포트",
    items: PREMIUM_CARDS.map((p) => ({ href: `#${p.key}`, label: p.title, emoji: p.emoji, image: animalImg(p.key), bg: animalBg(p.key) })),
  },
  POLICY_GROUP,
];

/** 헤더의 햄버거(≡) 메뉴: 즐길 수 있는 처음으로·자판기 목록·약관 안내 */
export function MachineMenuButton() {
  return (
    <HeaderMenu
      id="machine-menu"
      testId="machine-menu-button"
      buttonLabel="운세 메뉴 열기"
      panelLabel="운세 메뉴"
      groups={MACHINE_GROUPS}
      icon={
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      }
    />
  );
}
