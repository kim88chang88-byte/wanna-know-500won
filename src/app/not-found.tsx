import Link from "next/link";

/** 없는 주소로 들어왔을 때 보여 주는 도리 화면 */
export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-2 bg-hanok-cream px-4 text-center">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/dori/lost.webp" alt="지도를 들고 길을 찾는 수달 도사 도리" className="h-64 w-auto object-contain drop-shadow-[0_10px_10px_rgba(58,36,18,0.18)]" />
        <span aria-hidden="true" className="absolute -right-3 top-0 font-cute text-5xl text-hanok-amber">?</span>
      </div>
      <p className="mt-2 text-xs tracking-[0.12em] text-hanok-muted">404</p>
      <h1 className="font-cute text-2xl text-hanok-ink">앗, 길을 잃었어</h1>
      <p className="text-sm text-hanok-text">찾는 페이지가 없어. 도리가 처음으로 데려다줄게.</p>
      <Link href="/" className="hanok-btn mt-2 px-7 py-2.5 text-[17px]">처음으로 가기</Link>
    </main>
  );
}
