"use client";

import { useState } from "react";
import { SITUATION_KEYS, SITUATIONS, type SituationKey } from "@/lib/daily/situation";
import { CloseButton, ModalShell } from "./Modals";

/** 홈의 "지금 고민으로 뽑기" 입구와, 누르면 뜨는 상황 고르기 창. */
export function SituationEntry({ onPick, loggedIn = false }: { onPick: (question: string) => void; loggedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<SituationKey>("confess");
  return (
    <section data-testid="situation-entry" aria-label="지금 고민으로 뽑기" className="mx-auto mb-7 mt-3 w-full max-w-md px-4">
      <button type="button" data-testid="situation-open" onClick={() => setOpen(true)} className="flex min-h-[64px] w-full items-center gap-3 rounded-[20px] border-2 border-[#f0cf85] bg-[#fffdf6] px-4 py-3 text-left shadow-[0_4px_14px_rgba(120,80,20,0.1)] active:scale-[0.98]">
        <span aria-hidden="true" className="text-[26px]">💌</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-extrabold text-hanok-ink">지금 고민으로 뽑기</span>
          <span className="block text-[12px] font-semibold text-hanok-muted [word-break:keep-all]">고백해도 될까? 사도 될까? 오늘 답을 줄게</span>
        </span>
        <span aria-hidden="true" className="text-xl font-bold text-hanok-brown">›</span>
      </button>
      {open && (
        <ModalShell labelId="situation-title" panelClass="max-w-md p-5 max-h-[90vh] overflow-y-auto border-2 border-hanok-line" onClose={() => setOpen(false)}>
          <CloseButton onClose={() => setOpen(false)} />
          <div data-testid="situation-picker">
            <div className="mt-8 flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/saju-guide-dori.webp" alt="" aria-hidden="true" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              <h2 id="situation-title" className="flex-1 rounded-2xl bg-hanok-sand px-3.5 py-2.5 text-[14px] font-extrabold text-hanok-ink [word-break:keep-all]">오늘 뭐 때문에 궁금해? 하나만 골라 줘</h2>
            </div>
            <div role="radiogroup" aria-label="상황" className="mt-4 grid grid-cols-3 gap-2">
              {SITUATION_KEYS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={picked === k} data-testid={`situation-${k}`} onClick={() => setPicked(k)} className={`flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-[18px] border-2 px-1 text-[13px] font-extrabold text-hanok-ink [word-break:keep-all] ${picked === k ? "border-[#f0a530] bg-[#fdf0cf]" : "border-[#f0e0bb] bg-[#fffdf6]"}`}>
                  <span aria-hidden="true" className="text-[24px]">{SITUATIONS[k].emoji}</span>
                  {SITUATIONS[k].name}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="situation-go"
              onClick={() => {
                setOpen(false);
                onPick(SITUATIONS[picked].question);
              }}
              className="mt-4 min-h-[50px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 text-[15px] font-extrabold text-[#4a2a0c] shadow-[0_5px_14px_rgba(240,154,43,0.4)] active:scale-95"
            >
              {SITUATIONS[picked].question} 뽑기
            </button>
            <p className="mt-2 text-center text-[12px] font-bold text-[#6b5233]">{loggedIn ? "" : "로그인하면 "}하루 첫 1회 무료 · 그 뒤 조약돌 1개 (500원)</p>
          </div>
        </ModalShell>
      )}
    </section>
  );
}
