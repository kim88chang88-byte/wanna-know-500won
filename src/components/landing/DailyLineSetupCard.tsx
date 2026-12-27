"use client";

import { useState } from "react";
import { formatDateInput } from "@/lib/intake";
import { track } from "@/lib/track";

interface Teaser {
  line: string;
  tip: string;
}

/**
 * 로그인했지만 저장된 생년월일이 없는 회원용 홈 카드. (저장된 생년월일이 있으면 DailyLineCard 가 대신 보여요)
 * 생일을 적으면 그 자리에서 오늘의 도리 한마디를 보여 줘요. 계산에만 쓰고 아무것도 저장하지 않아요.
 * 저장은 운세 뽑기에서 생년월일 기억에 직접 동의했을 때만 되고, 그 뒤부터 이 카드 대신 한마디 카드가 나와요.
 */
export default function DailyLineSetupCard() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Teaser | null>(null);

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
      track("bday_read");
    } catch (err) {
      setState("error");
      setError(err instanceof Error && err.message ? err.message : "지금은 열 수 없어. 잠시 뒤에 다시 시도해 줘.");
    }
  }

  const tip = result ? result.tip.replace(/^(?:❄️|🫧)\s*/u, "") : "";
  return (
    <section data-testid="daily-line-setup" aria-label="오늘의 도리 한마디" className="mb-4 rounded-[28px] border border-[#f3d9a4]/80 bg-[#3a2412] px-4 py-3.5 shadow-[0_8px_26px_rgba(58,36,18,0.25)]">
      {result ? (
        <div role="status" className="text-[#fff3d6]">
          <p className="text-xs font-bold text-[#ffd98a]">오늘의 도리 한마디</p>
          <p className="mt-1.5 text-[15px] font-bold leading-relaxed [word-break:keep-all]">“{result.line}”</p>
          {tip && <p className="mt-2 rounded-2xl bg-white/10 px-3 py-2 text-[13px] font-semibold leading-relaxed [word-break:keep-all]">{tip}</p>}
          <p className="mt-2 text-[11.5px] text-[#e8dfca]/80">생일은 저장하지 않았어. 운세를 뽑을 때 도리가 생년월일을 기억하도록 동의하면, 다음부터는 눌러서 바로 열려.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="text-[#fff3d6]">
          <p className="text-[15px] font-bold">오늘의 도리 한마디가 궁금해?</p>
          <p className="mt-0.5 text-[12px] text-[#e8dfca]/85">생일만 적으면 바로 보여 줘 · 저장 안 해</p>
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              aria-label="생년월일 (양력)"
              data-testid="daily-setup-date"
              placeholder="생일  예) 2000-01-01"
              maxLength={10}
              value={value}
              disabled={state === "loading"}
              onChange={(e) => setValue(formatDateInput(e.target.value))}
              className="h-11 w-full min-w-0 flex-1 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 text-[16px] text-[#3a2412] placeholder:text-[#a8875a] focus:border-[#e0a43c] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button type="submit" data-testid="daily-setup-submit" disabled={state === "loading"} className="h-11 shrink-0 rounded-2xl bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-5 font-cute text-[17px] text-[#4a2a0c] transition active:scale-95 disabled:opacity-60">
              {state === "loading" ? "…" : "보기"}
            </button>
          </div>
          {state === "error" && <p role="alert" className="mt-1.5 text-xs text-[#ffb4a2]">{error}</p>}
        </form>
      )}
    </section>
  );
}
