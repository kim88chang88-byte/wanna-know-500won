import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// 콘텐츠 보안 정책(CSP): 다른 곳의 스크립트·프레임이 끼어드는 걸 막는 마지막 방어선이에요.
// Next.js 는 화면을 붙일 때 인라인 스크립트를 쓰므로 script-src 에 'unsafe-inline' 이 필요해요. (개발 모드는 eval 도 필요)
// 외부에서 받는 건 구글 폰트(글꼴·아이콘)와 카카오톡 공유 SDK(카카오 도메인만)예요. 사진은 https 주소와 data/blob(결과 카드 저장)을 허용해요.
const CSP = [
  "default-src 'self'",
  `script-src 'self' https://t1.kakaocdn.net https://developers.kakao.com 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' data: blob: https://*.kakao.com${isDev ? " ws: wss:" : ""}`,
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

// 토스페이먼츠 스크립트·통신·결제창만 따로 허용해요. 도리 메뉴판(결제 버튼)이 여러 화면에 있어서, 토스가 켜져 있을 때(TOSS_PAYMENTS_ENABLED=true)는 모든 화면에 적용해요. 꺼져 있으면 /pay/toss 에서만 허용해요.
const TOSS = "https://*.tosspayments.com";
const TOSS_CSP = CSP.replace("script-src 'self'", `script-src 'self' ${TOSS}`)
  .replace("connect-src 'self'", `connect-src 'self' ${TOSS}`)
  .replace("form-action 'self'", `form-action 'self' ${TOSS}`)
  .replace("object-src 'none'", `object-src 'none'; frame-src ${TOSS}`);

const TOSS_ON = process.env.TOSS_PAYMENTS_ENABLED === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 이 배포를 빌드한 시각 (관리자 점검 화면의 "배포 버전" 표시용)
  env: { NEXT_PUBLIC_BUILT_AT: new Date().toISOString() },
  poweredByHeader: false,
  // 기본 보안 헤더. (카카오 로그인은 주소 이동 방식이라 영향이 없어요)
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: TOSS_ON ? TOSS_CSP : CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // 같은 헤더 이름이면 뒤에 오는 것이 이겨요. 그래서 토스 화면용은 맨 뒤에 둬요.
      {
        source: "/pay/toss/:path*",
        headers: [{ key: "Content-Security-Policy", value: TOSS_CSP }],
      },
    ];
  },
};

export default nextConfig;
