import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MACHINES } from "@/components/landing/data";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { ZODIACS, ZODIAC_YEAR, zodiacBySlug, zodiacTitle } from "@/lib/zodiac";

export const dynamicParams = false;

export function generateStaticParams() {
  return ZODIACS.map((z) => ({ slug: z.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const z = zodiacBySlug(slug);
  if (!z) return {};
  const title = `${zodiacTitle(z)} · ${SERVICE_NAME}`;
  const description = `${ZODIAC_YEAR}년 ${z.name}띠 운세, 챙길 것과 조심할 것을 한 줄로. 생일만 넣으면 내 사주로 오늘의 한마디를 바로 볼 수 있어요.`;
  return {
    title,
    description,
    alternates: { canonical: `/zodiac/${z.slug}` },
    openGraph: { title, description, type: "article", locale: "ko_KR", url: `/zodiac/${z.slug}` },
  };
}

export default async function ZodiacPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const z = zodiacBySlug(slug);
  if (!z) notFound();
  const machine = MACHINES.find((m) => m.key === z.machine);
  return (
    <div className="min-h-screen bg-hanok-cream text-hanok-ink">
      <header className="border-b border-hanok-line bg-white/80">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5">
          <Link href="/" className="font-serifKr text-lg font-black text-hanok-brown">{SERVICE_NAME}</Link>
          <Link href="/zodiac" className="text-sm font-semibold text-hanok-muted">띠별 운세</Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-5 px-4 py-8">
        <div className="text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-hanok-muted">{z.hanja} · {ZODIAC_YEAR}년</p>
          <h1 className="mt-2 font-serifKr text-2xl font-bold sm:text-3xl">{zodiacTitle(z)}</h1>
          <p className="mt-3 text-[15px] leading-relaxed [word-break:keep-all]">{z.summary}</p>
        </div>
        <section className="rounded-2xl border border-hanok-line bg-white p-4">
          <h2 className="text-sm font-bold text-hanok-brown">조심할 것 하나</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed [word-break:keep-all]">{z.caution}</p>
        </section>
        {machine && (
          <section className="rounded-2xl border border-hanok-line bg-hanok-sand p-4">
            <h2 className="text-sm font-bold text-hanok-brown">이어서 봐 주는 친구</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed [word-break:keep-all]">
              <b>{machine.friend}</b>와 함께 {machine.name}을 볼 수 있어요. {machine.short}.
            </p>
          </section>
        )}
        <Link href="/?utm_source=zodiac" className="block rounded-full bg-hanok-brown py-3.5 text-center text-[15px] font-extrabold text-white">
          내 생일로 오늘의 운 보기
        </Link>
        <p className="text-center text-xs text-hanok-muted">띠별 한 줄은 재미와 참고용이에요. 같은 띠여도 태어난 날과 시간에 따라 사주는 달라요.</p>
        <nav aria-label="다른 띠" className="flex flex-wrap justify-center gap-2 pt-2">
          {ZODIACS.filter((o) => o.slug !== z.slug).map((o) => (
            <Link key={o.slug} href={`/zodiac/${o.slug}`} className="rounded-full border border-hanok-line bg-white px-3 py-1.5 text-[13px] font-semibold text-hanok-brown">
              {o.name}띠
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
