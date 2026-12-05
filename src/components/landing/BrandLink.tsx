import Link from "next/link";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { LOGO_IMAGE } from "./images";
import SafeImage from "./SafeImage";

/** 맨 위 왼쪽의 도유사주 로고 + 제목 + Beta 스티커. 랜딩과 보관함 같은 모든 화면이 똑같이 써요. */
export default function BrandLink({ heading = true, overlayBeta = false }: { heading?: boolean; overlayBeta?: boolean }) {
  const Title = heading ? "h1" : "p";
  return (
    <Link href="/" aria-label={`${SERVICE_NAME} 홈으로`} data-testid="home-link" className="flex items-center gap-2 sm:gap-2.5">
      <div className="relative w-10 h-10 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
        <SafeImage src={LOGO_IMAGE} alt="도유사주 로고" className="w-full h-full object-contain" fallback="🦦" fallbackClass="text-2xl" />
      </div>
      <div className="flex flex-col gap-[3px] sm:gap-1">
        {/* 도유 = Dory with you: Do와 you만 도유 글자색(보라→분홍)으로 살리고 나머지 영문은 회색 */}
        <span aria-hidden="true" data-testid="brand-tagline" className="font-cute text-[10px] min-[400px]:text-[11px] sm:text-[13px] leading-none whitespace-nowrap tracking-wide text-hanok-muted">
          <b className="font-normal text-hanok-brown">Do</b>ry with <b className="font-normal text-hanok-amber">you</b>
        </span>
        <Title className="font-cute font-normal text-[17px] min-[400px]:text-[22px] sm:text-[30px] leading-none whitespace-nowrap tracking-normal bg-gradient-to-r from-hanok-ink via-hanok-brown to-hanok-amber bg-clip-text text-transparent relative inline-flex items-center gap-1.5">
          도유사주
          <span
            data-testid="beta-sticker"
            className={`${overlayBeta ? "max-[399px]:absolute max-[399px]:-right-2 max-[399px]:-top-3 " : ""}-rotate-6 rounded-md border border-amber-300 bg-amber-100 px-1.5 py-0.5 font-sans text-[9px] font-extrabold uppercase leading-none tracking-wide text-amber-700 shadow-[1px_1px_0_0_rgba(217,119,6,0.35)] sm:text-[11px]`}
          >
            Beta
          </span>
        </Title>
      </div>
    </Link>
  );
}
