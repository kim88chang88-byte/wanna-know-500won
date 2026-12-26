"use client";

import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { useState } from "react";
import { track } from "@/lib/track";
import AskButtons from "@/components/chat/AskButtons";
import { CONCERN_ROOMS, concernRoom, type ConcernRoomKey } from "@/lib/concernRooms";

/** 상담실 첫 화면: 고민을 고르면 물어볼 거리 3개가 나오고, 누르면 그 상담가가 바로 답해요. */
export default function ConcernPicker({ onAsk, disabled = false }: { onAsk: (key: ConcernRoomKey, question: string) => void; disabled?: boolean }) {
  const [sel, setSel] = useState<ConcernRoomKey | null>(null);
  const cur = sel ? concernRoom(sel) : null;
  return (
    <section data-testid="concern-picker" aria-label="고민 고르기" className="px-4 pt-4">
      <p className="mb-2.5 text-center font-cute text-[20px] text-hanok-ink">요즘 뭐가 제일 신경 쓰여?</p>
      <div className="grid grid-cols-4 gap-2">
        {CONCERN_ROOMS.map((c) => (
          <button
            key={c.key}
            type="button"
            data-testid={`concern-${c.key}`}
            aria-pressed={sel === c.key}
            onClick={() => {
              if (sel !== c.key) track(`concern_${c.key}` as const);
              setSel(sel === c.key ? null : c.key);
            }}
            className={`flex flex-col items-center rounded-2xl px-0.5 pb-2 pt-2 shadow-[0_2px_8px_rgba(120,80,20,0.08)] ring-inset transition active:scale-95 ${sel === c.key ? "bg-[#fdefd0] ring-2 ring-[#f09a2b]" : "bg-[#fffdf6] ring-1 ring-[#f0dcae]"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.img} alt="" draggable={false} className="h-[56px] w-full object-contain" />
            <span className="mt-1 whitespace-nowrap font-cute text-[14.5px] text-hanok-ink">{c.label}</span>
          </button>
        ))}
      </div>
      {cur ? (
        <div className="mt-4" data-testid="concern-questions">
          <p className="mb-3 text-[13px] font-bold text-hanok-brown">{cur.who}한테 뭐부터 물어볼까?</p>
          <div className={disabled ? "pointer-events-none opacity-60" : ""}>
            <AskButtons questions={cur.questions} onPick={(q) => onAsk(cur.key, q)} />
          </div>
          <p className="mt-2 text-center text-[12px] text-hanok-muted">누르면 네 사주로 바로 답해 줄게 · {FREE_DAILY_LINE}</p>
        </div>
      ) : (
        <p className="mt-2 text-center text-[12px] text-hanok-muted">하나 고르면 물어볼 거리를 같이 골라 줄게</p>
      )}
    </section>
  );
}
