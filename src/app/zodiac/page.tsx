import Link from "next/link";
import type { Metadata } from "next";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { TOPICS } from "@/lib/topics";
import { ZODIACS, ZODIAC_YEAR } from "@/lib/zodiac";

export const metadata: Metadata = {
  title: `${ZODIAC_YEAR}년 띠별 운세 · ${SERVICE_NAME}`,
  description: `쥐띠부터 돼지띠까지 ${ZODIAC_YEAR}년 띠별 운세 한 줄 요약과 조심할 것. 생일만 넣으면 내 사주로 오늘의 한마디가 무료예요.`,
  alternates: { canonical: "/zodiac" },
};

export default function ZodiacIndex() {
  return (
    <div className="min-h-screen bg-hanok-cream text-hanok-ink">
      <header className="border-b border-hanok-line bg-white/80">
        <div className="mx-auto max-w-2xl px-4 py-3.5">
          <Link href="/" className="font-serifKr text-lg font-black text-hanok-brown">{SERVICE_NAME}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-center font-serifKr text-2xl font-bold">{ZODIAC_YEAR}년 띠별 운세</h1>
        <ul className="mt-6 grid grid-cols-2 gap-2.5">
          {ZODIACS.map((z) => (
            <li key={z.slug}>
              <Link href={`/zodiac/${z.slug}`} className="block rounded-2xl border border-hanok-line bg-white p-3.5 text-center text-[15px] font-bold text-hanok-brown">
                {z.name}띠 <span className="text-xs font-normal text-hanok-muted">{z.hanja}</span>
              </Link>
            </li>
          ))}
        </ul>
        <nav aria-label="주제별 운세" className="mt-6 flex flex-wrap justify-center gap-2">
          {TOPICS.map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="rounded-full border border-hanok-line bg-white px-3 py-1.5 text-[13px] font-semibold text-hanok-brown">
              {t.title}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
