import Script from "next/script";

// Vercel 방문 측정(Web Analytics). @vercel/analytics 패키지는 선택 의존성 충돌로 설치가 막혀,
// 패키지가 하는 일(초기화 + 스크립트 불러오기)을 그대로 직접 넣었어요.
// 대시보드에서 Web Analytics를 켜야 /_vercel/insights/script.js 가 응답해요(켜기 전에는 무시됨).
export default function VercelAnalytics() {
  return (
    <>
      <Script id="vercel-analytics-init" strategy="afterInteractive">
        {`window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };`}
      </Script>
      <Script src="/_vercel/insights/script.js" strategy="afterInteractive" data-sdkn="@vercel/analytics" defer />
    </>
  );
}
