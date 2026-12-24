import Link from "next/link";
import TrackLink from "@/components/TrackLink";
import { MACHINES } from "@/components/landing/data";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { TOPICS, type TopicInfo } from "@/lib/topics";

/** 주제 검색 페이지의 공통 모양. 띠별 페이지와 같은 틀이에요. */
export default function TopicPage({ topic }: { topic: TopicInfo }) {
  const machine = MACHINES.find((m) => m.key === topic.machine);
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
          <h1 className="font-serifKr text-2xl font-bold sm:text-3xl">{topic.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed [word-break:keep-all]">{topic.lead}</p>
        </div>
        {topic.sections.map((s) => (
          <section key={s.heading} className="rounded-2xl border border-hanok-line bg-white p-4">
            <h2 className="text-[15px] font-bold text-hanok-brown">{s.heading}</h2>
            {s.paragraphs.map((p) => (
              <p key={p} className="mt-2 text-[15px] leading-relaxed [word-break:keep-all]">{p}</p>
            ))}
          </section>
        ))}
        {machine && (
          <section className="rounded-2xl border border-hanok-line bg-hanok-sand p-4">
            <h2 className="text-sm font-bold text-hanok-brown">이어서 봐 주는 친구</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed [word-break:keep-all]">
              <b>{machine.friend}</b>와 함께 {machine.name}을 볼 수 있어요. {machine.short}.
            </p>
          </section>
        )}
        <TrackLink event="topic_free" href={`/?utm_source=${topic.slug}`} data-testid="topic-free" className="block rounded-full bg-hanok-brown py-3.5 text-center text-[15px] font-extrabold text-white">
          로그인 없이 오늘의 한마디 먼저 보기
        </TrackLink>
        {machine && (
          <TrackLink event="topic_cta" href={`/?utm_source=${topic.slug}&pick=${machine.key}`} data-testid="topic-cta" className="block rounded-full border border-hanok-brown bg-white py-3 text-center text-[14px] font-bold text-hanok-brown">
            {machine.name} 보러 가기
          </TrackLink>
        )}
        <p className="text-center text-xs text-hanok-muted">풀이는 재미와 참고용이에요. 중요한 결정은 스스로 판단해 주세요.</p>
        <nav aria-label="함께 보면 좋은 글" className="flex flex-wrap justify-center gap-2 pt-2">
          {TOPICS.filter((t) => t.slug !== topic.slug).map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="rounded-full border border-hanok-line bg-white px-3 py-1.5 text-[13px] font-semibold text-hanok-brown">
              {t.title}
            </Link>
          ))}
          <Link href="/zodiac" className="rounded-full border border-hanok-line bg-white px-3 py-1.5 text-[13px] font-semibold text-hanok-brown">
            띠별 운세
          </Link>
        </nav>
      </main>
    </div>
  );
}
