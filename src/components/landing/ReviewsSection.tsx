"use client";

import Icon from "@/components/Icon";
import { useEffect, useState } from "react";
import { SAMPLE_CAPSULES } from "./data";
import AutoMarquee from "./AutoMarquee";

interface PublicReview {
  id: number;
  rating: number;
  text: string;
  topic: string;
  /** 가린 닉네임 (장OO). 로그인 없이 쓴 후기는 null */
  name?: string | null;
}

/** 이 개수 이상 모이기 전에는 실제 후기 대신 '예시' 문구를 보여 줘요. (카드가 너무 적으면 흐르는 줄이 비어 보여요) */
const MIN_REAL = 3;

const TAGS = [
  "bg-hanok-sand0 text-white",
  "bg-amber-100 text-amber-800",
  "bg-emerald-100 text-emerald-800",
  "bg-hanok-sand text-hanok-brown",
  "bg-hanok-sand text-hanok-text",
];

function Stars({ n }: { n: number }) {
  return (
    <span className="whitespace-nowrap text-sm text-amber-400" aria-label={`5점 만점에 ${n}점`}>
      {"★".repeat(n)}
      <span className="text-gray-200">{"★".repeat(5 - n)}</span>
    </span>
  );
}

/**
 * 메인 화면의 후기 줄. 카드가 왼쪽에서 오른쪽으로 천천히 흘러가요.
 * 이용자가 직접 "가린 닉네임과 함께 공개해도 좋아요"를 고른 후기만 보여 주고, 아직 모자라면 '예시'를 보여 줘요.
 */
export default function ReviewsSection() {
  const [reviews, setReviews] = useState<PublicReview[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/reviews/public")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { reviews?: PublicReview[] } | null) => {
        if (alive && Array.isArray(d?.reviews)) setReviews(d.reviews);
      })
      .catch(() => {
        /* 못 불러오면 예시를 보여 줘요 */
      });
    return () => {
      alive = false;
    };
  }, []);

  const real = reviews && reviews.length >= MIN_REAL ? reviews : null;

  const cards = real
    ? real.map((r, i) => (
        <div key={r.id} className="card-water-glow mr-5 w-[280px] shrink-0 rounded-3xl border border-hanok-line bg-hanok-cream p-6 shadow-sm sm:w-[340px]">
          <div className="mb-4 flex items-center justify-between">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TAGS[i % TAGS.length]}`}>{r.topic}</span>
            <Stars n={r.rating} />
          </div>
          <p className="text-sm leading-relaxed text-hanok-ink break-keep">&ldquo;{r.text}&rdquo;</p>
          <p className="mt-3 text-[11px] text-hanok-muted">{r.name ? `${r.name} 님` : "도유사주 이용자"}</p>
        </div>
      ))
    : SAMPLE_CAPSULES.map((s) => (
        <div key={s.key} className={`card-water-glow mr-5 w-[280px] shrink-0 rounded-3xl border bg-hanok-cream p-6 shadow-sm sm:w-[340px] ${s.border}`}>
          <div className="mb-4 flex items-center justify-between">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.tagClass}`}>{s.tag}</span>
            <span className="text-xs text-hanok-muted">예시</span>
          </div>
          <p className="text-sm leading-relaxed text-hanok-ink">
            {s.parts.map((p, i) => (p.strong ? <strong key={i}>{p.text}</strong> : <span key={i}>{p.text}</span>))}
          </p>
        </div>
      ));

  return (
    <section className="mb-8 relative z-10" data-testid={real ? "review-section" : "sample-section"}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-hanok-sand text-hanok-brown">
            <Icon name={real ? "chat_bubble" : "bubble_chart"} className="text-[22px]" />
          </div>
          <div>
            <h3 className="font-cute text-xl font-normal text-hanok-ink sm:text-2xl">{real ? "도유사주를 만난 분들의 이야기" : "이런 운세 풀이가 나와"}</h3>
            <p className="text-xs text-hanok-muted">{real ? "실제로 사주를 확인한 이용자들의 솔직 후기에" : "수달 도사 '도리'가 건네는 한마디, 이런 느낌이야"}</p>
          </div>
        </div>
        {!real && (
          <span className="hidden rounded-full border border-hanok-line bg-hanok-sand px-3 py-1.5 text-xs font-semibold text-hanok-brown sm:inline-flex">예시 문구</span>
        )}
      </div>

      {/* 카드를 왼쪽에서 오른쪽으로 흘려. 같은 줄을 두 번 이어 붙여 끊김 없이 반복하고, 마우스를 올리면 멈춰.
          움직임 줄이기 설정이면 움직이지 않고 옆으로 밀어서 볼 수 있어. */}
      <AutoMarquee testId="sample-marquee" label={real ? "이용자 후기" : "풀이 예시"} speed={48} className="py-2">
        {() => <>{cards}</>}
      </AutoMarquee>
      <p className="mt-3 text-center text-[11px] text-hanok-muted">
        {real
          ? "* 이용자가 직접 공개에 동의한 후기만 닉네임을 가려서(예: 장OO) 보여 줘. 풀이는 사람마다 달라질 수 있어."
          : "* 예시 문구야. 실제 이용자의 기록이 아니며, 실제 풀이는 입력한 정보에 따라 달라져."}
      </p>
    </section>
  );
}
