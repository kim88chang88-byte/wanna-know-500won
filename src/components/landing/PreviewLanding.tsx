"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { BALANCE_SEEN_KEY } from "@/lib/balanceGame";
import { formatDateInput } from "@/lib/intake";
import { drawHref, PREVIEW_LOGIN_NOTE, PREVIEW_TOPIC_INFO, type PreviewTopic } from "@/lib/previewLanding";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { getBrowserStorage } from "@/lib/drawCounter";
import { ensureVid, track } from "@/lib/track";

interface Teaser {
  line: string;
  tip: string;
  caution?: string;
  ganzhi: string;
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
        body: JSON.stringify({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]), calendar: "solar" }),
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
  const tip = result ? result.tip.replace(/^(?:❄️|🫧)\s*/u, "") : "";

  return (
    <div data-testid="preview-landing" className="min-h-screen bg-[#3a2412] text-[#fff3d6]">
      <header className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
        <Link href="/" className="font-serifKr text-lg font-black text-[#ffdc8a]">{SERVICE_NAME}</Link>
        <span className="text-[12px] text-[#e8dfca]/80">가입 없이 무료</span>
      </header>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-12 pt-2">
        <div className="text-center">
          <p className="text-[12px] font-bold tracking-[0.2em] text-[#ffdc8a]">{info.label}</p>
          <h1 data-testid="preview-headline" className="mt-1 font-cute text-[26px] leading-tight text-[#fff3d6]">{info.headline}</h1>
          <p className="mt-2 text-[14px] text-[#e8dfca]/90">생일만 알려줘, 도리가 오늘의 한마디를 줄게!</p>
        </div>

        {!result ? (
          <form onSubmit={submit} className="flex flex-col gap-2 rounded-[26px] border border-[#f3d9a4]/80 bg-[#fff8ea]/95 p-3 shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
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
                className="h-12 w-full min-w-0 flex-1 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 text-[16px] text-[#3a2412] placeholder:text-[#a8875a] focus:border-[#e0a43c] focus:bg-white focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                data-testid="preview-submit"
                disabled={loading}
                className="h-12 shrink-0 rounded-2xl bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-5 font-cute text-[18px] text-[#4a2a0c] shadow-[0_4px_12px_rgba(240,154,43,0.5)] transition active:scale-95 disabled:opacity-60"
              >
                {loading ? "…" : "보기"}
              </button>
            </div>
            <p className="px-1 text-[11.5px] text-[#8a6a42]">양력 기준이야 · 계산에만 쓰고 저장 안 해 · 태어난 시간은 몰라도 돼</p>
            {state === "error" && <p role="alert" className="px-1 text-xs text-hanok-err">{error}</p>}
          </form>
        ) : (
          <>
            <div data-testid="preview-answer" className="rounded-[6px_22px_22px_22px] border border-[#f3d9a4]/80 bg-[#fff8ea] px-4 py-4 text-[#3a2412] shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
              <p className="mb-2 font-cute text-[17px] text-[#a8641a]">오늘의 도리 한마디</p>
              <p className="text-[16px] font-bold leading-relaxed [word-break:keep-all]">“{result.line}”</p>
              {tip && <p className="mt-3 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-[#7a4a14] [word-break:keep-all]">{tip}</p>}
              {result.caution && <p className="mt-2 rounded-2xl border border-[#f0d6a0] bg-white/70 px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-[#6b5233] [word-break:keep-all]">오늘 조심할 것: {result.caution}</p>}
            </div>

            <section data-testid="preview-next" aria-label="다음 단계" className="flex flex-col gap-2.5">
              <p className="text-center font-cute text-[19px]">{info.label}, 더 자세히 볼래?</p>

              <Link
                href="/premium"
                data-testid="preview-premium"
                onClick={() => track("lp_premium")}
                className="rounded-2xl border border-[#e6c887]/60 bg-white/[0.07] px-4 py-3 text-left transition active:scale-[0.98]"
              >
                <span className="block text-[15px] font-bold text-[#ffdc8a]">프리미엄 종합 사주 미리보기 체험</span>
                <span className="mt-0.5 block text-[12.5px] text-[#e8dfca]/85">생년월일시를 넣으면 20챕터 사주서의 앞부분을 무료로 읽어 볼 수 있어 · 로그인 필요 없음</span>
              </Link>

              <Link
                href={drawHref(topic)}
                data-testid="preview-draw"
                onClick={() => track("lp_draw")}
                className="flex min-h-[48px] flex-col justify-center rounded-2xl bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 py-3 text-[#4a2a0c] shadow-[0_4px_12px_rgba(240,154,43,0.5)] transition active:scale-[0.98]"
              >
                <span className="text-[15px] font-bold">500원으로 {info.label} 뽑기</span>
              </Link>

              <Link
                href="/chat"
                data-testid="preview-chat"
                onClick={() => track("lp_chat")}
                className="flex min-h-[48px] flex-col justify-center rounded-2xl border border-[#f3d9a4]/70 px-4 py-3 transition active:scale-[0.98]"
              >
                <span className="text-[15px] font-bold">도리에게 물어보기</span>
                <span className="text-[12px] text-[#e8dfca]/85">{FREE_DAILY_LINE}</span>
              </Link>

              <p data-testid="preview-login-note" className="text-center text-[12px] text-[#e8dfca]/85">{PREVIEW_LOGIN_NOTE}</p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
