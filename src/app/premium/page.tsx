import Link from "next/link";
import CloseLink from "./CloseLink";
import PremiumReportApp from "@/components/premium/PremiumReportApp";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { PREVIEW_OPEN_COUNT, PREVIEW_OPEN_PAGES } from "@/lib/premium/config";
import { PREMIUM_TOC } from "@/lib/premium/toc";
import { PREMIUM_PACK_SHORT } from "@/lib/priceCopy";
import { PREMIUM_PRICE_LABEL } from "@/lib/trialNotice";

export const metadata = {
  title: `프리미엄 종합 사주 미리보기 · ${SERVICE_NAME}`,
  description: `생년월일시를 넣으면 20챕터 프리미엄 종합 사주 중 앞 ${PREVIEW_OPEN_COUNT}챕터를 미리 볼 수 있어`,
};

export default function PremiumPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1d1a28] via-[#171520] to-[#0f0d16] text-[#f5efe0]">
      <header className="sticky top-0 z-40 border-b border-[#e6c887]/20 bg-[#14121c]/90 backdrop-blur">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <Link href="/" className="font-serifKr font-black text-lg text-[#e6c887]">
            🌙 {SERVICE_NAME}
          </Link>
          <CloseLink />
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="text-center">
          <p className="text-[10px] font-bold tracking-[0.32em] text-[#e6c887]">DORI PREMIUM REPORT</p>
          <div aria-hidden="true" className="mx-auto mt-3 flex items-center justify-center gap-2 text-[#e6c887]">
            <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#e6c887]/70" />
            <span className="text-[10px]">◆</span>
            <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#e6c887]/70" />
          </div>
          <h1 className="mt-4 font-serifKr font-bold text-2xl sm:text-3xl text-[#fbf3de]">프리미엄 종합 사주 미리보기</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#e8dfca]/85 [word-break:keep-all]">
            생년월일시만 넣으면 20챕터(약 100쪽) 사주서 중
            <br />앞 {PREVIEW_OPEN_COUNT}챕터(서문·사주 원국·나의 성향 등)를 <b className="text-[#e6c887]">무료</b>로 미리 볼 수 있어.
          </p>
        </div>
        <div data-testid="premium-price-line" className="rounded-2xl border border-[#e6c887]/40 bg-[#e6c887]/10 px-4 py-3 text-center">
          <p className="text-[15px] font-bold text-[#fbf3de]">
            조약돌 19개 ({PREMIUM_PRICE_LABEL}) · 앞 {PREVIEW_OPEN_COUNT}챕터 무료
          </p>
          <p className="mt-1 text-[12.5px] text-[#e8dfca]/80 [word-break:keep-all]">{PREMIUM_PACK_SHORT}</p>
        </div>
        <PremiumReportApp />
        <details data-testid="premium-toc" className="rounded-2xl border border-[#e6c887]/30 bg-white/[0.04] px-4 py-3">
          <summary className="cursor-pointer text-center text-sm font-bold text-[#f0d9a0]">20챕터 목차 보기</summary>
          <ol className="mt-3 space-y-1.5">
            {PREMIUM_TOC.map((title, i) => (
              <li key={title} className="flex items-start justify-between gap-2 text-[13px] leading-snug text-[#e8dfca]/85">
                <span>{title}</span>
                {/* 미리보기에서 열리는 쪽은 서버·화면과 같은 기준(PREVIEW_OPEN_PAGES)을 써요 */}
                <span className={`shrink-0 text-[11px] font-bold ${i + 1 < PREVIEW_OPEN_PAGES ? "text-emerald-300" : "text-[#e8dfca]/50"}`}>{i + 1 < PREVIEW_OPEN_PAGES ? "무료" : "🔒"}</span>
              </li>
            ))}
          </ol>
        </details>
        <p className="text-xs text-[#e8dfca]/50 text-center">참고용 풀이이며, 중요한 결정은 스스로 판단해 줘.</p>
      </main>
    </div>
  );
}
