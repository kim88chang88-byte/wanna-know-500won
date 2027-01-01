"use client";

import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { track } from "@/lib/track";
import { useImpression } from "@/lib/useImpression";
import { HotSticker } from "./ChatTabSticker";
import DoriIcon from "./DoriIcon";

/**
 * 로그인 전 홈의 도란톡 입구. 처음 온 사람이 도란톡이 있다는 걸 바로 알 수 있게, 생일 칸 아래에 놓아요.
 * 누르면 로그인 창이 뜨고, 로그인하고 돌아오면 도란톡으로 가요(하단 '도란톡' 탭과 같은 흐름).
 */
export default function GuestChatEntry({ onOpen }: { onOpen: () => void }) {
  const ref = useImpression<HTMLElement>("home_consult_view");
  return (
    <section ref={ref} data-testid="guest-chat-entry" aria-label="도란톡" className="relative mb-4 rounded-[22px] border border-[#f0cf85] bg-[#fff8ea] px-3.5 py-3.5 shadow-[0_4px_16px_rgba(120,80,20,0.12)]">
      <HotSticker className="-left-2 -top-[17px]" />
      <span data-testid="guest-chat-badge" className="inline-block rounded-full bg-[#dcebfa] px-3 py-1 text-[12px] font-bold text-[#3b6a99]">도리랑 도란도란</span>
      <p data-testid="guest-chat-title" className="mt-1 flex items-center gap-1 font-cute text-[30px] leading-tight text-[#8a4b2b]"><DoriIcon small />도란톡</p>
      <p className="mt-0.5 text-[12.5px] text-hanok-muted">내 사주로 답해줘 · {FREE_DAILY_LINE}</p>
      <button
        type="button"
        data-testid="guest-chat-go"
        onClick={() => {
          track("home_consult");
          onOpen();
        }}
        className="chat-shine mt-2.5 min-h-[44px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[13.5px] font-bold text-[#4a2a0c] shadow-sm active:scale-95"
      >
        도란톡 들어가기
      </button>
    </section>
  );
}
