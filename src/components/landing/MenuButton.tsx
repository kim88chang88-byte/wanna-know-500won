"use client";

import HeaderMenu, { type MenuGroup } from "./HeaderMenu";
import { MACHINES, PREMIUM_CARDS } from "./data";

// 개발용 계산 화면(/saju)은 배포(production)에서는 메뉴에도, 주소로도 열리지 않아요.
const SHOW_DEV_LINKS = process.env.NODE_ENV === "development";

/** 메뉴에 붙는 작은 캐릭터: 판매대마다 정해진 동물 (책·상담실과 같은 그림) */
const MENU_ANIMAL: Record<string, string> = {
  "machine-study": "friend-dori",
  "machine-success": "friend-dragon",
  "machine-compat": "friend-pair-rabbit",
  "machine-money": "friend-rabbit",
  "machine-love": "friend-panda",
  "machine-health": "friend-fox",
  "premium-all": "animal-otter",
};
const animalImg = (key: string) => (MENU_ANIMAL[key] ? `/images/${MENU_ANIMAL[key]}.webp` : undefined);

const HOME_GROUP: MenuGroup = {
  items: [
    { href: "/", label: "처음으로", emoji: "🏠" },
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
  { items: [{ href: "/wallet", label: "내 지갑", emoji: "👛" }] },
  {
    heading: "🐾 6대 운세 카드 (매일 첫 1회 무료)",
    items: MACHINES.map((m) => ({ href: `#${m.key}`, label: m.name, emoji: m.emoji, image: animalImg(m.key) })),
  },
  {
    heading: "👑 프리미엄 심층 리포트",
    items: PREMIUM_CARDS.map((p) => ({ href: `#${p.key}`, label: p.title, emoji: p.emoji, image: animalImg(p.key) })),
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
