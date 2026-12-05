"use client";

import { track } from "@/lib/track";
import { useEffect, useRef, useState } from "react";
import { formatDateInput, formatTimeInput } from "@/lib/intake";
import { ganzhiSentenceParts } from "@/lib/ganzhiMeaning";
import type { ChatCtx } from "@/lib/chatContext";

interface Teaser {
  line: string;
  tip: string;
  ganzhi: string;
}

/**
 * 처음 들어온 사람에게 도리가 손을 흔들며 다가와 별을 건네는 10초 영상이에요. (처음엔 소리 없이 한 번 재생하고 마지막 장면에서 멈춰요. "소리 켜기"를 누르면 소리와 함께 다시 재생해요)
 * 움직임 줄이기 설정이거나 영상을 못 불러오면 첫 장면 그림만 보여줘요.
 */
function DoriIntroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  useEffect(() => {
    // 움직임 줄이기 설정이면 재생하지 않고 첫 장면(poster)만 보여줘요
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
  }, []);

  // 소리 있는 자동 재생은 브라우저가 막아서, 누르면 처음부터 소리와 함께 다시 재생해요. (다시 누르면 소리만 꺼요)
  function toggleSound() {
    const v = ref.current;
    if (!v) return;
    if (sound) {
      v.muted = true;
      setSound(false);
      return;
    }
    v.muted = false;
    v.currentTime = 0;
    void v.play().catch(() => {
      v.muted = true;
      setSound(false);
    });
    setSound(true);
  }

  return (
    <div className="relative h-full w-full">
      <video
        ref={ref}
        data-testid="dori-intro-video"
        className="h-full w-full object-contain"
        poster="/videos/dori-intro-poster.jpg"
        muted
        playsInline
        autoPlay
        preload="auto"
        aria-label="도리가 손을 흔들며 다가와 별을 건네는 영상"
        onEnded={(e) => {
          e.currentTarget.pause();
          setSound(false);
        }}
      >
        <source src="/videos/dori-intro.mp4" type="video/mp4" />
      </video>
      <button
        type="button"
        data-testid="dori-video-sound"
        aria-pressed={sound}
        onClick={toggleSound}
        className="absolute right-3 top-3 flex h-9 items-center gap-1 rounded-full bg-black/45 px-3 text-[12.5px] font-bold text-white backdrop-blur-sm transition active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          {sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 5 6m0-6-5 6" />}
        </svg>
        {sound ? "소리 끄기" : "소리 켜기"}
      </button>
    </div>
  );
}

function scrollToFriends() {
  const el = document.getElementById("machines");
  if (!el) return;
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}

/**
 * 첫 화면: 도리가 먼저 말을 걸고, 생일을 채팅 답장처럼 넣으면 같은 자리에서 '오늘의 도리 한마디'를 보여줘요.
 * 가입 없이 쓸 수 있고, 입력값은 저장하지 않아요. (서버 /api/daily/try 는 계산만 해요)
 */
export default function BirthdayTeaser({ onOpenLogin }: { /** 로그인하면 이 한마디를 들고 곧바로 상담실로 가 */ onOpenLogin?: (chat: ChatCtx) => void } = {}) {
  const [value, setValue] = useState("");
  const [time, setTime] = useState("");
  const [showTime, setShowTime] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Teaser | null>(null);
  const [asked, setAsked] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) {
      setState("error");
      setError("생일을 2000-01-01 처럼 적어 줘.");
      return;
    }
    let hour: number | undefined;
    let minute: number | undefined;
    // 시간 칸을 열지 않았거나 비워 두면 '모름'으로 봐요. (적었는데 형식이 틀리면 알려줘요)
    if (showTime && time.trim() !== "") {
      const t = /^(\d{2}):(\d{2})$/.exec(time);
      if (!t || Number(t[1]) > 23 || Number(t[2]) > 59) {
        setState("error");
        setError("태어난 시간은 14:30 처럼 적거나, 모르면 비워 둬도 돼.");
        return;
      }
      hour = Number(t[1]);
      minute = Number(t[2]);
    }
    setAsked(`${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일${hour !== undefined ? ` ${time}` : ""}`);
    setState("loading");
    try {
      const res = await fetch("/api/daily/try", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), hour, minute }),
      });
      const data = (await res.json().catch(() => null)) as (Teaser & { error?: string }) | null;
      if (!res.ok || !data?.line) throw new Error(data?.error ?? "");
      setResult(data);
      setState("idle");
      track("bday_read");
    } catch (err) {
      setAsked(null);
      setState("error");
      setError(err instanceof Error && err.message ? err.message : "지금은 열 수 없어. 잠시 뒤에 다시 시도해 줘.");
    }
  }

  function again() {
    setResult(null);
    setAsked(null);
    setValue("");
    setTime("");
    setState("idle");
  }

  const loading = state === "loading";
  const parts = result ? ganzhiSentenceParts(result.ganzhi) : null;
  const tip = result ? result.tip.replace(/^(?:❄️|🫧)\s*/u, "") : "";

  const formEl = (
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-[26px] bg-white/95 p-3 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur">
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="생년월일 (양력)"
              data-testid="teaser-date"
              placeholder="생일  예) 2000-01-01"
              maxLength={10}
              value={value}
              disabled={loading}
              onChange={(e) => setValue(formatDateInput(e.target.value))}
              className="h-12 w-full min-w-0 flex-1 rounded-2xl border border-brand-100 bg-brand-50 px-3.5 text-[16px] text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-300 focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading}
              className="h-12 shrink-0 rounded-2xl bg-brand-500 px-5 font-cute text-[18px] text-white shadow-md transition active:scale-95 disabled:opacity-60"
            >
              {loading ? "…" : "보기"}
            </button>
          </div>
          {showTime && (
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="태어난 시간"
              data-testid="teaser-time"
              placeholder="태어난 시간  예) 14:30 (몰라도 돼)"
              maxLength={5}
              value={time}
              disabled={loading}
              onChange={(e) => setTime(formatTimeInput(e.target.value))}
              className="h-11 w-full min-w-0 rounded-2xl border border-brand-100 bg-brand-50 px-3.5 text-[15px] text-gray-900 placeholder:text-gray-400 transition-colors focus:border-brand-300 focus:bg-white focus:outline-none"
            />
          )}
          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              data-testid="teaser-time-toggle"
              aria-expanded={showTime}
              onClick={() => {
                setShowTime((v) => !v);
                if (showTime) setTime("");
              }}
              className="py-1.5 text-[12.5px] font-semibold text-brand-600"
            >
              {showTime ? "태어난 시간 접기" : "+ 태어난 시간도 알면 더 정확해"}
            </button>
            <span className="flex items-center gap-0.5 text-[11px] text-gray-500">
              <span aria-hidden="true" className="material-symbols-outlined text-[13px]">lock</span>
              계산에만 쓰고 저장 안 해
            </span>
          </div>
          {state === "error" && <p role="alert" className="px-1 text-xs text-rose-600">{error}</p>}
        </form>
  );

  if (!result) {
    return (
      <section
        id="daily-try"
        data-testid="birthday-teaser"
        aria-label="도리의 인사"
        className="relative -mx-4 mb-6 mt-0 flex h-[calc(100svh-12rem)] min-h-[520px] lg:h-[calc(100svh-7rem)] flex-col overflow-hidden bg-[#1e1238] sm:-mx-6 sm:rounded-[28px] lg:mx-0"
      >
        {/* 영상 뒤를 채우는 흐린 배경 (영상이 가로 비율이라 세로 화면에선 위아래가 비어요) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/videos/dori-intro-poster.jpg" alt="" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1e1238]/40 via-transparent to-[#1e1238]/85" />

        <div className="relative mx-auto flex min-h-0 w-full max-w-3xl flex-1 items-center">
          <div className="w-full" style={{ aspectRatio: "16 / 9" }}>
            <DoriIntroVideo />
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md px-4 pb-3">
          <p className="mb-2 text-center font-cute text-[17px] text-white drop-shadow">생일만 알려줘, 오늘의 한마디를 줄게!</p>
          {formEl}
          <button type="button" onClick={scrollToFriends} className="mx-auto mt-2 flex items-center gap-1 py-1.5 text-[12.5px] font-semibold text-white/85">
            도리 친구들 먼저 보기
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="daily-try"
      data-testid="birthday-teaser"
      aria-label="오늘의 도리 한마디"
      className="mx-auto mb-7 mt-1 flex w-full max-w-md flex-col gap-2.5"
    >
      <div className="flex justify-center pb-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/stickers/nod.webp" alt="고개를 끄덕이는 수달 도사 도리" width={215} height={220} className="dori-bob h-auto w-[84px] object-contain" />
      </div>

      {asked && (
        <div className="dori-pop self-end rounded-[20px_6px_20px_20px] bg-brand-500 px-4 py-2.5 text-[15px] text-white shadow-sm">{asked}</div>
      )}

      {loading && (
        <div className="dori-pop flex items-center gap-1.5 self-start rounded-[6px_20px_20px_20px] bg-white px-4 py-3.5" role="status">
          <span className="mr-1.5 text-sm text-slate-500">물길 읽는 중</span>
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-brand-500" />
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-brand-500" style={{ animationDelay: "200ms" }} />
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-brand-500" style={{ animationDelay: "400ms" }} />
        </div>
      )}

      {result && (
        <>
          <div data-testid="teaser-answer" className="dori-pop self-stretch rounded-[6px_22px_22px_22px] border border-brand-100 bg-white px-4 py-4 shadow-[0_6px_22px_rgba(109,68,204,0.14)]">
            <p className="mb-2 font-cute text-[17px] text-brand-600">오늘의 도리 한마디</p>
            {parts && (
              <p className="mb-2 text-[13px] font-semibold leading-relaxed text-slate-600 [word-break:keep-all]">
                {parts.map((p, i) =>
                  p.hl ? (
                    <mark key={i} className="rounded-sm bg-transparent px-0.5 font-bold text-slate-900" style={{ backgroundImage: "linear-gradient(transparent 50%, #f3dcff 50%)" }}>
                      {p.text}
                    </mark>
                  ) : (
                    <span key={i}>{p.text}</span>
                  ),
                )}
              </p>
            )}
            <p data-testid="teaser-line" className="text-[16px] font-bold leading-relaxed text-slate-800 [word-break:keep-all]">“{result.line}”</p>
            {tip && <p className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-sky-800 [word-break:keep-all]">{tip}</p>}
          </div>

          <div className="dori-pop mt-1 flex flex-col gap-2" style={{ animationDelay: "300ms" }}>
            <button
              type="button"
              data-testid="teaser-friends"
              onClick={scrollToFriends}
              className="h-[52px] w-full rounded-[18px] bg-brand-500 font-cute text-[18px] text-white shadow-[0_6px_16px_rgba(128,87,224,0.35)] transition active:scale-[0.98]"
            >
              더 궁금한 건 친구들한테 물어봐
            </button>
            <div className="flex gap-2">
              {onOpenLogin && (
                <button
                  type="button"
                  data-testid="teaser-chat-login"
                  onClick={() => onOpenLogin({ kind: "daily", summary: `오늘의 한마디: ${result.line}\n오늘의 팁: ${result.tip}\n오늘 일진: ${result.ganzhi}` })}
                  className="h-11 flex-1 rounded-2xl border border-brand-200 bg-white text-[13.5px] font-semibold text-brand-700 transition active:scale-[0.98]"
                >
                  도리한테 이어서 묻기
                </button>
              )}
              <button type="button" onClick={again} className="h-11 flex-1 rounded-2xl border border-sky-200 bg-sky-50 text-[13.5px] font-semibold text-sky-700 transition active:scale-[0.98]">
                다른 생일로 보기
              </button>
            </div>
          </div>
        </>
      )}

    </section>
  );
}
