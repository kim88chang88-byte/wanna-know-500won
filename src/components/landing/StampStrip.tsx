"use client";

import { useEffect, useRef, useState } from "react";
import { STREAK_FOR_TICKET } from "@/lib/stampReward";
import FreeCountdown from "./FreeCountdown";
import type { StampView } from "./useStamps";

/**
 * 지갑 줄 왼쪽의 출석 도장과, 무료 뽑기를 다 쓴 날의 충전 시계예요. 줄을 따로 차지하지 않게 그림과 숫자만 보여줘요.
 * 도장을 누르면 자세한 설명(보너스 뽑기, 조약돌 안내, 도장 저장)이 작은 창으로 열려요.
 */
export default function StampStrip({ stamp, tickets, free, coins, onRefill }: { stamp: StampView | null; tickets: number; free: number; coins: number; onRefill?: () => void }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const filled = stamp?.filled ?? 0;
  return (
    <div ref={wrap} className="relative flex items-center gap-1.5">
      {(stamp || tickets > 0) && (
        <button
          ref={button}
          type="button"
          data-testid="stamp-strip"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="stamp-info"
          aria-label={`출석 ${stamp?.text ?? "도장"}${tickets > 0 ? ` · 보너스 뽑기 ${tickets}장` : ""}. 자세히 보기`}
          // 보이는 크기는 지갑 칩과 같게, 누르는 자리는 위아래로 조금 더 넓게
          className="relative flex h-6 shrink-0 items-center gap-[3px] rounded-full border border-hanok-line bg-hanok-cream/95 px-1.5 text-[11px] font-extrabold leading-none text-rose-600 shadow-sm before:absolute before:-inset-x-1 before:-inset-y-2 before:content-[''] active:scale-95 sm:h-7"
        >
          {Array.from({ length: STREAK_FOR_TICKET }, (_, i) => (
            <span
              key={i}
              data-testid={i < filled ? "stamp-dot-on" : "stamp-dot-off"}
              aria-hidden="true"
              className={
                i < filled
                  ? "flex h-4 w-4 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#e4574a,#b32b22)] text-[8px] font-black text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.35),0_1px_2px_rgba(0,0,0,0.25)]"
                  : "h-4 w-4 rounded-full border-[1.5px] border-dashed border-[#d9b97a]"
              }
            >
              {i < filled ? "도" : null}
            </span>
          ))}
          {tickets > 0 && (
            <span data-testid="ticket-badge" aria-hidden="true">
              🎟{tickets}
            </span>
          )}
        </button>
      )}
      {free <= 0 && <FreeCountdown onElapsed={onRefill} />}
      {open && (
        <div id="stamp-info" data-testid="stamp-info" className="absolute left-0 top-full z-50 mt-2.5 w-64 space-y-1.5 rounded-2xl border border-hanok-line bg-hanok-cream p-3.5 text-left text-[12.5px] leading-relaxed text-hanok-muted shadow-[0_10px_30px_rgba(58,36,18,0.25)] [word-break:keep-all]">
          <p className="text-[13.5px] font-extrabold text-hanok-ink">{stamp?.text ?? "출석 도장"}</p>
          <p>{STREAK_FOR_TICKET}일 연속으로 뽑으면 보너스 뽑기 1장을 줄게.</p>
          {tickets > 0 && <p className="font-bold text-rose-600">보너스 뽑기 {tickets}장이 있어. 오늘 무료를 다 쓰면 쓸 수 있어.</p>}
          {free <= 0 && <p>오늘 무료 뽑기는 다 썼어. 밤 12시에 다시 채워져.{coins > 0 ? " 그 전에 뽑으면 조약돌을 쓰는데, 쓰기 전에 한 번 더 물어볼게." : ""}</p>}
          {stamp?.onSave && (
            <button type="button" data-testid="stamp-save" onClick={stamp.onSave} className="mt-1 w-full rounded-full bg-hanok-sand py-2.5 text-[12.5px] font-bold text-hanok-brown active:scale-[0.98]">
              도장 받은 날짜를 내 계정에 저장하기
            </button>
          )}
        </div>
      )}
    </div>
  );
}
