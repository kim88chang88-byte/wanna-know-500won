"use client";

import { useEffect, useState } from "react";
import { getBrowserStorage } from "@/lib/drawCounter";

export const SAJU_GUIDE_LINES = [
  "사주는 오래오래 쌓인 흐름의 지도야.",
  "도리가 그 흐름의 길을 읽어 줄 테니, 너는 \"어, 맞네?\" 싶은 대목에서는 고개를 끄덕여 줘.",
  "조금 다르게 느껴지는 곳은 참고만 하고, 너만의 선택으로 길을 만들어 가면 돼 🌙",
] as const;

const SEEN_KEY = "doyu_saju_guide_seen";

/** 결과서 맨 앞의 도리 말풍선으로 보여 주는 "사주, 이렇게 읽어 봐" 접이식 안내. 처음 한 번은 펼쳐 보이고, 그다음부터는 접어 둬요. */
export default function SajuGuide({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      const st = getBrowserStorage();
      if (!st?.getItem(SEEN_KEY)) {
        setOpen(true);
        st?.setItem(SEEN_KEY, "1");
      }
    } catch {
      setOpen(true);
    }
  }, []);
  const bar = dark ? "border-[#e6c887]/30 bg-white/[0.06] text-[#f0d9a0]" : "border-hanok-line bg-white text-hanok-brown";
  return (
    <section data-testid="saju-guide" aria-label="사주 읽는 법" className="mb-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`flex w-full items-center gap-2 rounded-2xl border p-1.5 pr-3 text-left text-[13px] font-extrabold shadow-sm ${bar}`}>
        <span aria-hidden="true" className="h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-hanok-line bg-hanok-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/saju-guide-dori.webp" alt="" className="h-full w-full object-cover object-[30%_22%]" />
        </span>
        {/* 좁은 화면에서는 쉼표 뒤에서 두 줄로 나뉘어, 오른쪽 "접기"가 칸 밖으로 밀리지 않아요 */}
        <span className="min-w-0 leading-[1.3]">
          <span className="inline-block">도리가 알려 줄게,</span> <span className="inline-block">사주 이렇게 읽어 봐</span>
        </span>
        <span aria-hidden="true" className="ml-auto shrink-0 whitespace-nowrap text-[12px] font-bold opacity-60">{open ? "접기 ▲" : "펼치기 ▼"}</span>
      </button>
      {open && (
        <div
          data-testid="saju-guide-card"
          className={`mt-2 overflow-hidden rounded-[22px] border border-hanok-line bg-hanok-cream ${dark ? "shadow-[0_0_0_1px_rgba(230,200,135,.35),0_4px_16px_rgba(0,0,0,.4)]" : "shadow-[0_6px_18px_rgba(58,36,18,0.1)]"}`}
        >
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/saju-guide-dori.webp" alt="" aria-hidden="true" className="block aspect-[1/0.95] w-full object-cover object-[50%_25%]" />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-transparent from-45% to-[#1e1208]/80" />
            <p className="absolute inset-x-3.5 bottom-3 text-[16px] font-extrabold leading-snug text-hanok-cream [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]">도리가 알려 줄게,<br />사주 이렇게 읽어 봐 ✨</p>
          </div>
          <div className="space-y-1.5 px-3.5 pb-3.5 pt-3 text-[13px] leading-relaxed text-hanok-text">
            {SAJU_GUIDE_LINES.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
