"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { BALANCE_SEEN_KEY } from "@/lib/balanceGame";
import { formatDateInput } from "@/lib/intake";
import type { TodayStatement } from "@/lib/daily/topicToday";
import { ganzhiMeaning } from "@/lib/ganzhiMeaning";
import { drawHref, PREVIEW_LOGIN_NOTE, PREVIEW_TOPIC_INFO,  type BirthTraits, type PreviewTopic } from "@/lib/previewLanding";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { getBrowserStorage } from "@/lib/drawCounter";
import { ensureVid, track } from "@/lib/track";

interface Teaser {
  line: string;
  tip: string;
  caution?: string;
  ganzhi: string;
  traits?: BirthTraits | null;
  statement?: TodayStatement;
}

/**
 * 인스타 링크 스티커로 들어오는 미리보기 랜딩. 열자마자 생일 칸이 보이고, 로그인 없이 오늘의 한마디까지 봐요.
 * 그 다음에 프리미엄 미리보기(무료), 500원 뽑기, 상담실로 이어 가요. 뽑기·상담실은 로그인이 필요하다는 안내를 결과 화면에서 미리 보여 줘요.
 * 입력한 생일은 저장하지 않아요. (/api/daily/try 는 계산만 해요)
 */
export default function PreviewLanding({ topic }: { topic: PreviewTopic }) {
  const info = PREVIEW_TOPIC_INFO[topic];
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Teaser | null>(null);

  useEffect(() => {
    // 링크로 온 사람도 방문·유입 경로(?utm_source=)가 기록되게 홈과 같은 방식으로 알려요. 실패해도 화면엔 영향이 없어요.
    void (async () => {
      try {
        const utm = new URLSearchParams(window.location.search).get("utm_source") ?? "";
        await fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid: ensureVid(), utm, friend: false, ref: document.referrer }) });
      } catch {
        /* 기록이 안 돼도 괜찮아요 */
      }
    })();
    track("lp_view");
    // 이 화면에서 이미 미리보기를 겪었으니, 홈으로 넘어가도 첫 방문 밸런스게임 팝업이 또 뜨지 않게 해요.
    try {
      getBrowserStorage()?.setItem(BALANCE_SEEN_KEY, "1");
    } catch {
      /* 저장이 막혀 있으면 그대로 둬요 */
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) {
      setState("error");
      setError("생일을 2000-01-01 처럼 적어 줘.");
      return;
    }
    setState("loading");
    try {
      const res = await fetch("/api/daily/try", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), calendar: "solar", topic }),
      });
      const data = (await res.json().catch(() => null)) as (Teaser & { error?: string }) | null;
      if (!res.ok || !data?.line) throw new Error(data?.error ?? "");
      setResult(data);
      setState("idle");
      track("lp_done");
      track("bday_read");
    } catch (err) {
      setState("error");
      setError(err instanceof Error && err.message ? err.message : "지금은 열 수 없어. 잠시 뒤에 다시 시도해 줘.");
    }
  }

  const loading = state === "loading";
  const tip = result ? result.tip.replace(/^(?:❄️|🫧)\s*/u, "").replace(/^오늘의 작은 실천:\s*/, "") : "";
  const caution = result?.caution ? result.caution.replace(/^오늘 조심할 것:\s*/, "") : "";
  const today = result ? ganzhiMeaning(result.ganzhi, true) : null;
  const traits = result?.traits ?? null;
  const st = result?.statement ?? null;

  return (
    <div data-testid="preview-landing" className="min-h-screen bg-gradient-to-b from-[#fdf6ea] via-[#eef4fd] to-[#d9e8fb] text-[#1f2f55]">
      <header className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
        <Link href="/" aria-label={`${SERVICE_NAME} 홈`} data-testid="preview-logo">
          <Image src="/images/logo.webp" alt={SERVICE_NAME} width={46} height={46} priority className="h-[46px] w-[46px] rounded-[13px] shadow-[0_3px_10px_rgba(60,80,160,0.28)]" />
        </Link>
        <span className="rounded-full bg-white/70 px-2.5 py-1 text-[12px] font-semibold text-[#5a6f9a]">가입 없이 무료</span>
      </header>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-12 pt-1">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#1f2f55] px-3 py-1 text-[12px] font-bold text-white">{info.label} ✦</span>
          <h1 data-testid="preview-headline" className="mt-2 font-cute text-[30px] leading-tight text-[#14224a]">{info.headline}</h1>
          {!result && <p className="mt-2 text-[14px] text-[#4a5f8a]">생일만 알려줘, 도리가 오늘의 한마디를 줄게!</p>}
        </div>

        {!result ? (
          <>
            <div className="flex justify-center">
              <Image src="/images/friend-dori.webp" alt="도리" width={120} height={170} priority className="h-[150px] w-auto object-contain" />
            </div>
            <form onSubmit={submit} className="flex flex-col gap-2 rounded-[26px] border border-white bg-white/85 p-3 shadow-[0_8px_24px_rgba(80,120,190,0.18)]">
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  autoFocus
                  aria-label="생년월일 (양력)"
                  data-testid="preview-date"
                  placeholder="생일  예) 2000-01-01"
                  maxLength={10}
                  value={value}
                  disabled={loading}
                  onChange={(e) => setValue(formatDateInput(e.target.value))}
                  className="h-12 w-full min-w-0 flex-1 rounded-2xl border border-[#cfdcf3] bg-[#f3f7ff] px-3.5 text-[16px] text-[#1f2f55] placeholder:text-[#8a9bbd] focus:border-[#5a86d8] focus:bg-white focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  data-testid="preview-submit"
                  disabled={loading}
                  className="h-12 shrink-0 rounded-2xl bg-gradient-to-b from-[#ffd36e] to-[#f2a93b] px-5 font-cute text-[18px] text-[#4a2a0c] shadow-[0_4px_12px_rgba(240,154,43,0.45)] transition active:scale-95 disabled:opacity-60"
                >
                  {loading ? "…" : "보기"}
                </button>
              </div>
              <p className="px-1 text-[11.5px] text-[#6a7ea8]">양력 기준이야 · 계산에만 쓰고 저장 안 해 · 태어난 시간은 몰라도 돼</p>
              {state === "error" && <p role="alert" className="px-1 text-xs text-hanok-err">{error}</p>}
            </form>
          </>
        ) : (
          <>
            <div data-testid="preview-answer" className="flex items-end gap-1">
              <Image src="/images/friend-dori.webp" alt="도리" width={110} height={156} priority className="h-[150px] w-auto shrink-0 object-contain" />
              <div className="relative mb-4 min-w-0 flex-1 rounded-[22px] rounded-bl-[6px] border border-white bg-white/95 px-4 py-3.5 shadow-[0_8px_24px_rgba(80,120,190,0.2)]">
                {st ? (
                  <div data-testid="preview-statement" className="text-[15.5px] font-bold leading-relaxed text-[#14224a] [word-break:keep-all]">
                    <p>
                      {st.intro} {st.element && <span className="rounded-md bg-[#fff1d6] px-1 font-extrabold" style={{ color: st.element.color }}>{st.element.label}</span>}
                      {st.rest}
                    </p>
                    <p className="mt-1.5">{st.action}</p>
                  </div>
                ) : (
                  <p className="text-[15px] font-semibold leading-relaxed [word-break:keep-all]">“{result.line}”</p>
                )}
                {(traits || today) && (
                  <p data-testid="preview-today" className="mt-2 text-[12.5px] leading-relaxed text-[#5a6f9a] [word-break:keep-all]">
                    {traits ? `타고난 기운은 ${traits.element}(${traits.elementHanja}), ${traits.vibe}이야. ` : ""}
                    {today ? `${today}.` : ""}
                  </p>
                )}
              </div>
            </div>

            {(tip || caution) && (
              <div className="grid grid-cols-2 gap-3">
                {tip && (
                  <section className="rounded-3xl bg-white/80 px-3 py-3.5 text-center shadow-[0_4px_16px_rgba(80,120,190,0.12)]">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#cfe3fb] text-[20px]">🌱</span>
                    <h2 className="mt-1.5 font-cute text-[17px] text-[#14224a]">오늘의 작은 실천</h2>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4a5f8a] [word-break:keep-all]">{tip}</p>
                  </section>
                )}
                {caution && (
                  <section className="rounded-3xl bg-white/80 px-3 py-3.5 text-center shadow-[0_4px_16px_rgba(80,120,190,0.12)]">
                    <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#ecd6f5] text-[20px]">🛡️</span>
                    <h2 className="mt-1.5 font-cute text-[17px] text-[#14224a]">오늘 조심할 것</h2>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#4a5f8a] [word-break:keep-all]">{caution}</p>
                  </section>
                )}
              </div>
            )}

            <section data-testid="preview-next" aria-label="다음 단계" className="flex flex-col gap-2.5">
              <Link
                href="/?chatLogin=1"
                data-testid="preview-chat"
                onClick={() => track("lp_chat")}
                className="flex min-h-[84px] items-center gap-3 rounded-[40px] border-2 border-[#f5dc9c] bg-gradient-to-b from-[#ffe39a] to-[#f2b94d] px-3.5 py-3 text-[#4a2a0c] shadow-[0_8px_22px_rgba(240,170,60,0.45)] transition active:scale-[0.98]"
              >
                <Image src="/images/dori-face.webp" alt="" width={60} height={60} className="h-[60px] w-[60px] shrink-0 rounded-full border-2 border-white bg-white object-contain" />
                <span className="flex min-w-0 flex-1 flex-col items-center">
                  <span className="font-cute text-[24px] leading-tight">도리에게 물어보기</span>
                  <span className="mt-0.5 rounded-full bg-white/50 px-3 py-0.5 text-[12.5px] font-bold text-[#7a4a14]">{FREE_DAILY_LINE}</span>
                </span>
                <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[18px] font-black text-[#c8741a]">›</span>
              </Link>

              <Link
                href={drawHref(topic)}
                data-testid="preview-draw"
                onClick={() => track("lp_draw")}
                className="flex min-h-[54px] items-center justify-between gap-2 rounded-3xl border-2 border-[#cfe0fa] bg-white/90 px-4 py-2.5 transition active:scale-[0.98]"
              >
                <span className="text-[16px] font-extrabold text-[#2a4a9a]"><span className="text-[#1a56d6]">500원</span>으로 {info.label} 뽑기</span>
                <span aria-hidden className="text-[20px] font-black text-[#8aa6d8]">›</span>
              </Link>

              <Link
                href="/premium"
                data-testid="preview-premium"
                onClick={() => track("lp_premium")}
                className="py-1 text-center text-[13px] font-semibold text-[#7a6a3a]"
              >
                👑 프리미엄 종합 사주 미리보기 ›
              </Link>

              <p data-testid="preview-login-note" className="text-center text-[12px] text-[#6a7ea8]">{PREVIEW_LOGIN_NOTE}</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
