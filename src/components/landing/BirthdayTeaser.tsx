"use client";

import { FREE_DAILY_LINE } from "@/lib/freeRules";
import Icon from "@/components/Icon";
import { track } from "@/lib/track";
import { useEffect, useRef, useState } from "react";
import { describeTime, formatDateInput, formatTimeInput } from "@/lib/intake";
import { ganzhiSentenceParts } from "@/lib/ganzhiMeaning";
import type { ChatCtx } from "@/lib/chatContext";
import AskCards from "./AskCards";
import DoriStarMotion from "./DoriStarMotion";
import TeaserShare from "./TeaserShare";

interface Teaser {
  line: string;
  tip: string;
  caution?: string;
  ganzhi: string;
}

/**
 * 처음 들어온 사람에게 도리가 손을 흔들며 다가와 별을 건네는 10초 영상이에요. (처음엔 소리 없이 한 번 재생하고 마지막 장면에서 멈춰요. "소리 켜기"를 누르면 소리와 함께 다시 재생해요)
 * 움직임 줄이기 설정이거나 영상을 못 불러오면 첫 장면 그림만 보여줘요.
 */
function DoriIntroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [sound, setSound] = useState(false);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    // 움직임 줄이기 설정이면 재생하지 않고 첫 장면(poster)만 보여줘요
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ref.current?.pause();
  }, []);

  // 영상이 끝나면 나오는 "다시보기": 처음부터 소리 없이 다시 재생해요 (소리는 "소리 켜기"로)
  function replay() {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.currentTime = 0;
    setSound(false);
    setEnded(false);
    void v.play().catch(() => setEnded(true));
  }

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
    setEnded(false);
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
        className="h-full w-full object-cover"
        poster="/videos/dori-intro-poster.jpg"
        muted
        playsInline
        autoPlay
        preload="auto"
        aria-label="도리가 손을 흔들며 다가와 별을 건네는 영상"
        onEnded={(e) => {
          e.currentTarget.pause();
          setSound(false);
          setEnded(true);
        }}
      >
        <source src="/videos/dori-intro.mp4" type="video/mp4" />
      </video>
      {ended && (
        <button
          type="button"
          data-testid="dori-video-replay"
          onClick={replay}
          aria-label="영상 다시 보기"
          className="dori-pop absolute left-3 top-3 flex h-9 items-center gap-1 rounded-full bg-black/45 px-3 text-[12.5px] font-bold text-white backdrop-blur-sm transition active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber"
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 3-6.7" />
            <path d="M3 4v5h5" />
          </svg>
          다시보기
        </button>
      )}
      <button
        type="button"
        data-testid="dori-video-sound"
        aria-pressed={sound}
        onClick={toggleSound}
        className="absolute right-3 top-3 flex h-9 items-center gap-1 rounded-full bg-black/45 px-3 text-[12.5px] font-bold text-white backdrop-blur-sm transition active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber"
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
export default function BirthdayTeaser({ onOpenLogin, onDraw }: { /** 한마디 다음 단계: 로그인하고 오늘의 무료 한 장 보기 */ onDraw?: () => void; /** 로그인하면 이 한마디와 고른 질문을 들고 곧바로 상담실로 가 */ onOpenLogin?: (chat: ChatCtx, ask?: string) => void } = {}) {
  const [value, setValue] = useState("");
  const [lunar, setLunar] = useState(false);
  const [leap, setLeap] = useState(false);
  const [time, setTime] = useState("");
  const [showTime, setShowTime] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Teaser | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  // 한마디가 나오면 영상 아래로 밀려 안 보이지 않게, 한마디 카드가 화면 위쪽에 오도록 부드럽게 내려가요
  useEffect(() => {
    if (!result) return;
    const t = window.setTimeout(() => {
      const el = answerRef.current;
      if (!el) return;
      const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const top = el.getBoundingClientRect().top + window.scrollY - 150;
      window.scrollTo({ top: Math.max(0, top), behavior: calm ? "auto" : "smooth" });
    }, 350);
    return () => window.clearTimeout(t);
  }, [result]);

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
    setAsked(`${lunar ? `음력 ${leap ? "윤" : ""}` : ""}${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일${hour !== undefined ? ` ${time}` : ""}`);
    setState("loading");
    try {
      const res = await fetch("/api/daily/try", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), hour, minute, calendar: lunar ? "lunar" : "solar", isLeapMonth: lunar && leap }),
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
    setLunar(false);
    setLeap(false);
    setTime("");
    setState("idle");
  }

  const loading = state === "loading";
  const parts = result ? ganzhiSentenceParts(result.ganzhi) : null;
  const tip = result ? result.tip.replace(/^(?:❄️|🫧)\s*/u, "") : "";

  const formEl = (
        <form onSubmit={submit} className="flex flex-col gap-2 rounded-[26px] border border-[#f3d9a4]/80 bg-[#fff8ea]/90 p-3 shadow-[0_8px_30px_rgba(58,36,18,0.45)] backdrop-blur-md">
          <div className="flex items-center gap-2 px-0.5">
            <div role="group" aria-label="양력 음력 선택" className="flex rounded-full bg-[#fdefd0] p-0.5">
              {([false, true] as const).map((isLunar) => (
                <button
                  key={String(isLunar)}
                  type="button"
                  data-testid={isLunar ? "teaser-cal-lunar" : "teaser-cal-solar"}
                  aria-pressed={lunar === isLunar}
                  disabled={loading}
                  onClick={() => {
                    setLunar(isLunar);
                    if (!isLunar) setLeap(false);
                  }}
                  className={`h-8 rounded-full px-4 text-[13.5px] font-bold transition ${lunar === isLunar ? "bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm" : "text-[#8a6a42]"}`}
                >
                  {isLunar ? "음력" : "양력"}
                </button>
              ))}
            </div>
            {lunar && (
              <label className="flex items-center gap-1.5 text-[13px] font-semibold text-[#7a4a14]">
                <input type="checkbox" data-testid="teaser-leap" checked={leap} onChange={(e) => setLeap(e.target.checked)} className="h-4 w-4 accent-[#f09a2b]" />
                윤달이야
              </label>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label={lunar ? "생년월일 (음력)" : "생년월일 (양력)"}
              data-testid="teaser-date"
              placeholder={lunar ? "음력 생일  예) 2000-01-01" : "생일  예) 2000-01-01"}
              maxLength={10}
              value={value}
              disabled={loading}
              onChange={(e) => setValue(formatDateInput(e.target.value))}
              className="h-12 w-full min-w-0 flex-1 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 text-[16px] text-[#3a2412] placeholder:text-[#a8875a] transition-colors focus:border-[#e0a43c] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading}
              className="h-12 shrink-0 rounded-2xl bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-5 font-cute text-[18px] text-[#4a2a0c] shadow-[0_4px_12px_rgba(240,154,43,0.5)] transition active:scale-95 disabled:opacity-60"
            >
              {loading ? "…" : "무료 보기"}
            </button>
          </div>
          <p data-testid="teaser-nosave" className="flex items-center justify-center gap-1 px-1 text-[12px] font-semibold text-[#8a6a42]">
            <Icon name="lock" className="text-[14px]" />
            생일은 계산에만 쓰고 저장 안 해
          </p>
          {showTime && (
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="태어난 시간"
              data-testid="teaser-time"
              placeholder="태어난 시간  숫자만 눌러 줘 예) 1430 (몰라도 돼)"
              maxLength={5}
              value={time}
              disabled={loading}
              onChange={(e) => setTime(formatTimeInput(e.target.value))}
              className="h-11 w-full min-w-0 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 text-[15px] text-[#3a2412] placeholder:text-[#a8875a] transition-colors focus:border-[#e0a43c] focus:bg-white focus:outline-none"
            />
          )}
          {showTime && time.trim() !== "" && (
            <p data-testid="teaser-time-preview" className={`px-1 text-[12px] font-bold ${describeTime(time) ? "text-[#a8641a]" : "text-[#a8875a]"}`}>
              {describeTime(time) ? `→ ${describeTime(time)}으로 볼게` : time.length >= 5 ? "시각이 맞는지 다시 확인해 줘 (예: 07:30)" : "숫자를 더 눌러 줘 (예: 730 → 07:30)"}
            </p>
          )}
          <div className="flex items-center justify-center gap-2 px-1">
            <button
              type="button"
              data-testid="teaser-time-toggle"
              aria-expanded={showTime}
              onClick={() => {
                setShowTime((v) => !v);
                if (showTime) setTime("");
              }}
              className="py-1.5 text-[12.5px] font-semibold text-[#a8641a]"
            >
              {showTime ? "태어난 시간 접기" : "+ 태어난 시간도 알면 더 정확해"}
            </button>
          </div>
          {state === "error" && <p role="alert" className="px-1 text-xs text-hanok-err">{error}</p>}
        </form>
  );

  if (!result) {
    return (
      <section
        id="daily-try"
        data-testid="birthday-teaser"
        aria-label="도리의 인사"
        className="relative -mx-4 mb-6 mt-0 flex pb-2 flex-col overflow-hidden bg-[#3a2412] sm:-mx-6 sm:rounded-[28px] lg:mx-0"
      >
        {/* 자막이 영상 맨 아래쪽(약 90% 지점)에 박혀 있어서, 영상은 정사각형~16:9 사이로 보여 자막이 안 잘리게 하고 입력창은 그 바로 아래에 이어 붙여요 */}
        {/* 세로가 짧은 화면(인스타·카톡 앱 안 브라우저 등)에서는 영상 높이를 줄여서 생일 칸과 "보기" 버튼이 아래 메뉴에 가리지 않게 해요. 원본이 16:9라 그 비율까지는 위아래가 잘리지 않아요 */}
        <div className="relative mx-auto h-[clamp(56.25vw,calc(100svh_-_360px),100vw)] w-full max-w-3xl shrink-0 sm:aspect-video sm:h-auto">
          <DoriIntroVideo />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#3a2412] to-transparent" />
        </div>

        <div className="relative mx-auto -mt-1 w-full max-w-md px-4 pb-3 pt-0">
          <p className="mb-2 text-center font-cute text-[18px] text-[#fff3d6]">생일만 넣으면 오늘의 한마디가 무료!</p>
          {formEl}
          <button type="button" onClick={scrollToFriends} className="mx-auto mt-1.5 flex items-center gap-1 py-1.5 text-[12.5px] font-semibold text-[#fff3d6]/90">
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
      className="relative -mx-4 mb-6 mt-0 flex flex-col overflow-hidden bg-[#3a2412] pb-5 sm:-mx-6 sm:rounded-[28px] lg:mx-0"
    >
      {/* 입력 화면과 같은 장면(도리가 별을 건네는 마지막 모습)을 위에 두고, 아래는 같은 갈색 바탕으로 이어 가요 */}
      <div role="img" aria-label="별을 돌리며 웃는 수달 도사 도리" className="relative mx-auto aspect-[4/3] w-full max-w-3xl shrink-0 overflow-hidden sm:aspect-video">
        <div className="dori-pop h-full w-full">
          <DoriStarMotion />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#3a2412] to-transparent" />
      </div>

      <div className="relative mx-auto -mt-3 flex w-full max-w-md flex-col gap-2.5 px-4">
      {asked && (
        <div className="dori-pop self-end rounded-[20px_6px_20px_20px] bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 py-2.5 text-[15px] font-semibold text-[#4a2a0c] shadow-[0_4px_12px_rgba(240,154,43,0.4)]">{asked}</div>
      )}

      {loading && (
        <div className="dori-pop flex items-center gap-1.5 self-start rounded-[6px_20px_20px_20px] bg-[#fff8ea] px-4 py-3.5" role="status">
          <span className="mr-1.5 text-sm text-[#8a6a42]">물길 읽는 중</span>
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-[#f09a2b]" />
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-[#f09a2b]" style={{ animationDelay: "200ms" }} />
          <span className="dori-dot h-[7px] w-[7px] rounded-full bg-[#f09a2b]" style={{ animationDelay: "400ms" }} />
        </div>
      )}

      {result && (
        <>
          <div ref={answerRef} data-testid="teaser-answer" className="dori-pop self-stretch rounded-[6px_22px_22px_22px] border border-[#f3d9a4]/80 bg-[#fff8ea] px-4 py-4 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
            <p className="mb-2 font-cute text-[17px] text-[#a8641a]">오늘의 도리 한마디</p>
            {parts && (
              <p className="mb-2 text-[13px] font-semibold leading-relaxed text-[#6b5233] [word-break:keep-all]">
                {parts.map((p, i) =>
                  p.hl ? (
                    <mark key={i} className="rounded-sm bg-transparent px-0.5 font-bold text-[#3a2412]" style={{ backgroundImage: "linear-gradient(transparent 50%, #ffdc8a 50%)" }}>
                      {p.text}
                    </mark>
                  ) : (
                    <span key={i}>{p.text}</span>
                  ),
                )}
              </p>
            )}
            <p data-testid="teaser-line" className="text-[16px] font-bold leading-relaxed text-[#3a2412] [word-break:keep-all]">“{result.line}”</p>
            {tip && <p className="mt-3 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-[#7a4a14] [word-break:keep-all]">{tip}</p>}
            {result.caution && <p data-testid="teaser-caution" className="mt-2 rounded-2xl border border-[#f0d6a0] bg-white/70 px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-[#6b5233] [word-break:keep-all]">오늘 조심할 것: {result.caution}</p>}
          </div>

          <div className="dori-pop mt-1 flex flex-col gap-2" style={{ animationDelay: "300ms" }}>
            {onDraw && (
              <button
                type="button"
                data-testid="teaser-draw"
                onClick={() => {
                  track("teaser_draw");
                  onDraw();
                }}
                className="min-h-[56px] w-full rounded-2xl bg-gradient-to-b from-[#ffd36e] to-[#f2a93b] px-4 py-3 font-cute text-[19px] text-[#4a2a0c] shadow-[0_4px_14px_rgba(240,154,43,0.5)] transition active:scale-[0.98]"
              >
                2027 신년운 무료로 한 장 뽑기 🎴
              </button>
            )}
            {onOpenLogin && (
              // 다음 행동은 위의 뽑기 하나예요. 도리에게 묻기는 접어 두고, 펼치면 전처럼 질문을 고를 수 있어요.
              <details
                data-testid="teaser-ask"
                className="text-center"
                onToggle={(e) => {
                  if ((e.currentTarget as HTMLDetailsElement).open) track("teaser_ask_open");
                }}
              >
                <summary className="cursor-pointer list-none py-2 text-[13px] font-semibold text-[#e8dfca] underline underline-offset-4">도리에게 물어보고 싶으면 ›</summary>
                <div className="pt-1 text-left">
                  <p className="mb-3 text-center font-cute text-[19px] text-[#fff3d6]">도리에게 하나만 더 물어볼래?</p>
                  <AskCards
                    onPick={(q) => {
                      track("teaser_ask");
                      onOpenLogin({ kind: "daily", summary: `오늘의 한마디: ${result.line}\n오늘의 팁: ${result.tip}\n오늘 일진: ${result.ganzhi}` }, q);
                    }}
                  />
                  <p className="mt-2 text-center text-[12px] text-[#e8dfca]">로그인하면 도란톡에서 이어서 답해 줄게 · {FREE_DAILY_LINE}</p>
                </div>
              </details>
            )}
            <div className="flex justify-center gap-5">
              <button type="button" data-testid="teaser-friends" onClick={scrollToFriends} className="py-2 text-[13px] font-semibold text-[#e8dfca] underline underline-offset-4 transition active:opacity-60">
                다른 운세 고르기
              </button>
              <button type="button" onClick={again} className="py-2 text-[13px] font-semibold text-[#e8dfca] underline underline-offset-4 transition active:opacity-60">
                다른 생일로 보기
              </button>
            </div>
          </div>

          <TeaserShare line={result.line} />
        </>
      )}

      </div>
    </section>
  );
}
