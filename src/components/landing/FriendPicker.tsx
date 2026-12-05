"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FREE_PRICE_LABEL, MACHINES, type MachineCard } from "./data";
import { IMAGES } from "./images";
import SafeImage from "./SafeImage";

/** 카드마다 그 운을 맡은 친구의 장면 그림이에요 */
const SCENE: Record<string, string> = {
  "machine-study": "/images/scene-dori.webp",
  "machine-success": "/images/scene-dragon.webp",
  "machine-compat": "/images/scene-pair.webp",
  "machine-money": "/images/scene-rabbit.webp",
  "machine-love": "/images/scene-panda.webp",
  "machine-health": "/images/scene-fox.webp",
};

export type SpinHandler = (key: string, fortune: string, price: string, premium?: boolean) => void;

/**
 * 운세 카드: 운마다 맡은 동물 친구가 있어요. 카드를 누르면 그 친구가 폴짝 뛰며 아래에서 말풍선 창이 올라오고,
 * "물어보기"를 누르면 지금까지와 같은 뽑기 흐름(조약돌 연출 → 입력 창)으로 이어져요.
 */
export default function FriendPicker({ onSpin, lastKey = null }: { onSpin: SpinHandler; lastKey?: string | null }) {
  const [picked, setPicked] = useState<MachineCard | null>(null);
  const [hop, setHop] = useState<{ key: string; n: number } | null>(null);

  function pick(m: MachineCard) {
    setHop((h) => ({ key: m.key, n: (h?.n ?? 0) + 1 }));
    setPicked(m);
  }

  return (
    <>
      <div data-testid="machine-grid" className="grid grid-cols-2 gap-2.5 pt-1 lg:grid-cols-3 lg:gap-4">
        {MACHINES.map((m) => (
          <div key={m.key} className="relative">
            {m.sticker === "NEW" && (
              <span data-testid="machine-sticker" className="pointer-events-none absolute -right-1 -top-2 z-10 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-2 py-0.5 text-[10.5px] font-black tracking-wide text-hanok-ink ring-2 ring-hanok-cream">
                NEW
              </span>
            )}
            {lastKey === m.key && (
              <span data-testid="last-drawn" className="pointer-events-none absolute -top-2 left-2.5 z-10 rounded-full border border-hanok-line bg-hanok-cream px-2 py-0.5 text-[10px] font-bold text-hanok-brown shadow-sm">
                지난번에 봤어
              </span>
            )}
            <button
              type="button"
              id={m.key}
              data-testid="machine-card"
              aria-label={`${m.name}: ${m.friend}에게 물어보기`}
              aria-haspopup="dialog"
              onClick={() => pick(m)}
              className="group flex h-full w-full scroll-mt-24 flex-col items-center rounded-[28px] border border-hanok-line/80 bg-hanok-cream p-2 pb-3.5 text-center shadow-[0_6px_20px_rgba(58,36,18,0.12)] transition active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
            >
              <span key={hop?.key === m.key ? hop.n : 0} className={`relative block aspect-square w-full overflow-hidden rounded-[20px] bg-hanok-sand ${hop?.key === m.key ? "friend-hop" : ""}`}>
                <SafeImage src={SCENE[m.key] ?? IMAGES[m.image]} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" fallback={m.emoji} />
              </span>
              <span className="mt-2.5 px-1 font-cute text-[18px] text-hanok-ink">{m.name}</span>
              <span className="mt-0.5 px-1 text-[12.5px] leading-snug text-hanok-text [word-break:keep-all]">{m.short}</span>
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-[12px] text-hanok-muted">기본 조약돌 1개(500원) · 궁합 조약돌 2개(1,000원) · 매일 첫 1회 무료</p>

      {picked && (
        <FriendSheet
          m={picked}
          onClose={() => setPicked(null)}
          onAsk={() => {
            const m = picked;
            setPicked(null);
            onSpin(m.key, m.fortune, m.price ?? FREE_PRICE_LABEL, m.premium);
          }}
        />
      )}
    </>
  );
}

function FriendSheet({ m, onClose, onAsk }: { m: MachineCard; onClose: () => void; onAsk: () => void }) {
  const askRef = useRef<HTMLButtonElement>(null);
  const compat = m.premium === true;

  useEffect(() => {
    askRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 운세 카드 영역(main)은 z-10 쌓임 맥락 안이라서, 아래 메뉴보다 위에 뜨도록 창은 body 에 붙여요.
  return createPortal(
    <div className="fixed inset-0 z-[65] flex items-end justify-center" data-no-click-fx>
      <button type="button" aria-label="닫기" onClick={onClose} className="sheet-fade absolute inset-0 bg-[rgba(58,36,18,0.4)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="friend-sheet-title"
        data-testid="friend-sheet"
        className="sheet-up relative w-full max-w-md rounded-t-[30px] bg-hanok-cream px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_rgba(58,36,18,0.2)]"
      >
        <div className="flex items-center justify-between">
          <span aria-hidden="true" className="mx-auto h-[5px] w-11 rounded-full bg-hanok-line" />
          <button type="button" onClick={onClose} aria-label="닫기" className="absolute right-3 top-2 flex h-11 w-11 items-center justify-center text-hanok-muted">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="mt-4 flex items-start gap-3.5">
          <span className="friend-hop relative block h-[96px] w-[96px] shrink-0 overflow-hidden rounded-[22px] bg-hanok-sand">
            <SafeImage src={SCENE[m.key] ?? IMAGES[m.image]} alt={m.friend} className="h-full w-full object-cover" fallback={m.emoji} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id="friend-sheet-title" className="font-cute text-[20px] font-normal text-hanok-ink">{m.name}</h3>
            <p className="mt-1.5 rounded-[4px_18px_18px_18px] bg-hanok-sand px-3.5 py-2.5 text-[15px] leading-relaxed text-hanok-ink [word-break:keep-all]">{m.voice}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-hanok-line bg-hanok-sand px-3.5 py-3">
          <span className="flex items-center gap-2 text-[15px] font-semibold text-hanok-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/coin-500.webp" alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain" />
            {compat ? "조약돌 2개 · 1,000원" : "조약돌 1개 · 500원"}
          </span>
          <span className="text-[12.5px] font-semibold text-hanok-brown">{compat ? "상대 생일도 필요해" : "매일 첫 1회는 무료"}</span>
        </div>

        <button
          ref={askRef}
          type="button"
          data-testid="friend-ask"
          onClick={onAsk}
          className="mt-3.5 h-[54px] w-full rounded-[18px] bg-gradient-to-b from-hanok-amber-light to-hanok-amber font-cute text-[19px] text-hanok-ink shadow-[0_6px_16px_rgba(240,154,43,0.45)] transition active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
        >
          {compat ? "둘이 보러 가기" : "물어보기"}
        </button>
      </div>
    </div>,
    document.body,
  );
}
