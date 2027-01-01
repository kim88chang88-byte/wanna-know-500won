"use client";

import { useEffect, useState } from "react";
import { monthFortune, monthNumber, openMonthKey } from "@/lib/daily/monthly";

/** 홈의 "N월의 내 운세" 입구. 달은 한국 날짜로 화면에서 정해요(25일부터 다음 달). */
export function MonthEntryCard({ onOpen, loggedIn = false }: { onOpen: (fortune: string) => void; loggedIn?: boolean }) {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => setKey(openMonthKey()), []);
  if (!key) return null;
  const m = monthNumber(key);
  return (
    <section data-testid="month-entry" aria-label={`${m}월 운세`} className="mx-auto mt-3 w-full max-w-md px-4">
      <div className="rounded-[24px] border-2 border-[#f0cf85] bg-gradient-to-br from-[#fff8ea] to-[#ffedc4] p-4 text-left shadow-[0_8px_22px_rgba(120,80,20,0.14)]">
        <p className="flex flex-wrap items-center gap-2 text-[12px] font-extrabold text-[#a8641a]">
          <span className="rounded-full bg-[#e8552d] px-2.5 py-1 text-white">새로 열림</span>
          매달 25일에 다음 달이 열려
        </p>
        <div className="mt-2.5 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[19px] font-extrabold text-hanok-ink">{m}월의 내 운세</h2>
            <p className="mt-1 text-[13px] font-semibold leading-normal text-hanok-muted [word-break:keep-all]">좋은 날, 조심할 날, 주마다 달라지는 흐름</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/saju-guide-dori.webp" alt="" aria-hidden="true" className="h-[72px] w-[72px] shrink-0 rounded-2xl object-cover" />
        </div>
        <button type="button" data-testid="month-entry-go" onClick={() => onOpen(monthFortune(key))} className="mt-3 min-h-[48px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 text-[15px] font-extrabold text-[#4a2a0c] shadow-[0_5px_14px_rgba(240,154,43,0.4)] active:scale-95">
          {m}월 운세 보기
        </button>
        <p className="mt-2 text-center text-[12px] font-bold text-[#6b5233] [word-break:keep-all]">{loggedIn ? "" : "로그인하면 "}하루 첫 1회 무료 · 그 뒤 조약돌 1개 (500원)</p>
      </div>
    </section>
  );
}
