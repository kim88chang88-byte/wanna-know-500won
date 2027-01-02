import FeedbackButton from "@/components/FeedbackButton";
import ClickBubbles from "@/components/ClickBubbles";
import VercelAnalytics from "@/components/VercelAnalytics";
import type { Metadata, Viewport } from "next";
import "./globals.css";

// 환경 변수가 비어 있어도 공유 미리보기 그림 주소가 항상 실제 도메인으로 만들어지게 기본값을 둬요.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://doyusaju.com";
const TITLE = "도유사주 | 생년월일로 보는 오늘의 운세";
const DESCRIPTION = "생일만 넣으면 오늘의 한마디가 무료! 수달 도사 도리가 풀어 주는 사주·궁합·신년운. 로그인하면 매일 첫 1회 무료";

export const metadata: Metadata = {
  // 공유할 때 미리보기 주소를 만들 기준 주소 (배포 주소를 NEXT_PUBLIC_SITE_URL 로 넣어요)
  metadataBase: new URL(SITE_URL),
  // 구글 서치 콘솔 소유권 확인용 값 (공개되는 값이라 비밀이 아니에요)
  verification: { google: "j8KdDCpojGifQttJEDAzXKObmUOrsfLug90Ru48tpq0" },
  title: TITLE,
  description: DESCRIPTION,
  icons: { icon: "/images/logo.png", apple: "/images/apple-logo.png" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", locale: "ko_KR", images: [{ url: "/images/og-share.jpg", width: 1200, height: 630, alt: "별을 건네며 웃는 수달 도사 도리" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/images/og-share.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Noto+Serif+KR:wght@500;600;700;900&family=Jua&family=Gaegu:wght@400;700&family=Single+Day&family=Hahmlet:wght@400;700;800&display=swap"
          rel="stylesheet"
        />
        {/* 쓰는 아이콘 17개만 받아. 새 아이콘을 쓰면 아래 주소의 icon_names(가나다 순)에 이름을 추가해야 보여. */}
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined&icon_names=arrow_downward,bubble_chart,calendar_today,chat_bubble,close,download,folder_special,home,keyboard_arrow_down,link,lock,magic_button,menu_book,person,verified,wb_sunny,workspace_premium"
          rel="stylesheet"
        />
      </head>
      <body className="bg-hanok-cream text-hanok-ink font-sans antialiased selection:bg-hanok-line">{children}
        <ClickBubbles />
        <FeedbackButton />
        <VercelAnalytics />
      </body>
    </html>
  );
}
