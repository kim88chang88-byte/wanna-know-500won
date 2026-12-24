"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { PremiumReportView } from "@/lib/premium/types";
import { buildShareText, type ShareMode, type ShareReading } from "@/lib/shareText";
import { getBrowserStorage } from "@/lib/drawCounter";
import { readMyCode, withRef } from "@/lib/referral";
import { siteOrigin } from "@/lib/siteOrigin";
import { track } from "@/lib/track";

/** 풀이 글 전체(또는 핵심 요약)와 도유사주 링크를 한꺼번에 보내는 버튼. 서버에 저장하지 않고 이 기기에서 글을 만들어요. */
export default function ShareFullButton({ report, reading, topic, name, partnerName, className = "" }: { report: PremiumReportView; reading?: ShareReading | null; topic: string; name?: string | null; partnerName?: string | null; className?: string }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ShareMode>("full");
  const [withName, setWithName] = useState(true);
  const [msg, setMsg] = useState("");
  const myName = name ?? report.viewerName ?? null;

  // 창이 떠 있는 동안 뒤 화면이 같이 밀리지 않게 해요.
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [open]);

  async function send() {
    const url = withRef(siteOrigin(), readMyCode(getBrowserStorage()));
    const text = buildShareText(report, reading ?? null, { mode, name: myName, withName, topic, url, partnerName });
    try {
      if (navigator.share) {
        await navigator.share({ title: "도유사주", text });
        track("share_text");
        setOpen(false);
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      track("share_text");
      setMsg("풀이와 링크를 복사했어. 보낼 곳에 붙여넣어 줘 ❄️");
    } catch {
      setMsg("복사하지 못했어. 잠시 뒤에 다시 시도해 줘.");
    }
    setOpen(false);
  }

  return (
    <div className={className} data-testid="share-full" data-no-click-fx="">
      <button type="button" onClick={() => { setMsg(""); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-hanok-line bg-hanok-cream px-5 py-2 text-sm font-bold text-hanok-brown shadow-sm active:scale-95">
        📤 풀이 전체 공유하기
      </button>
      {msg && <p role="status" className="mt-1.5 text-[11.5px] text-hanok-text">{msg}</p>}
      {/* 결과 화면의 등장 애니메이션 안에서는 fixed 가 화면이 아니라 긴 결과 영역에 붙어서, 창은 body 에 바로 띄워요. */}
      {open && createPortal(
        <div data-no-click-fx="" className="fixed inset-0 z-[140] flex items-end justify-center overscroll-contain bg-black/40" role="dialog" aria-modal="true" aria-label="공유 방식 고르기" onClick={() => setOpen(false)}>
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[22px] bg-hanok-cream px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-left shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-center text-[14px] font-extrabold text-hanok-ink">어떻게 보낼까?</p>
            {([
              ["full", "📜 풀이 전체", "소제목별 풀이 글 전부 + 도유사주 링크 (잠긴 풀이는 빠져)"],
              ["short", "✨ 핵심만 요약", "한 줄 결론과 핵심 + 링크 (짧게)"],
            ] as const).map(([k, t, d]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={`mt-2 block w-full rounded-2xl border-[1.5px] px-3 py-2.5 text-left ${mode === k ? "border-hanok-amber bg-hanok-sand" : "border-hanok-line/70 bg-hanok-cream"}`}>
                <b className="text-[13px] text-hanok-ink">{t}</b>
                <span className="mt-0.5 block text-[11px] leading-snug text-hanok-muted">{d}</span>
              </button>
            ))}
            {myName && (
              <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-hanok-text">
                <input type="checkbox" checked={withName} onChange={(e) => setWithName(e.target.checked)} className="h-4 w-4 accent-[#f09a2b]" />
                내 이름 넣기 (끄면 &ldquo;친구&rdquo;로 보내)
              </label>
            )}
            <button type="button" onClick={() => void send()} className="mt-3 w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-sm font-extrabold text-hanok-ink active:scale-[0.98]">
              보내기
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
