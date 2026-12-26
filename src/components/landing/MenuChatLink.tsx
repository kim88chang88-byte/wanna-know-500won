"use client";

import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { track } from "@/lib/track";
import { useImpression } from "@/lib/useImpression";

/** 메뉴판 아래 한 줄 입구(로그인 전): 운세 대신 고민을 바로 묻고 싶은 사람을 상담실로 보내요. */
export default function MenuChatLink({ onOpen }: { onOpen: () => void }) {
  const ref = useImpression<HTMLButtonElement>("menu_consult_view");
  return (
    <button
      ref={ref}
      type="button"
      data-testid="menu-chat-link"
      onClick={() => {
        track("menu_consult");
        onOpen();
      }}
      className="mx-auto mt-3 flex min-h-[44px] w-full max-w-[460px] items-center justify-center gap-2 rounded-full border border-[#f0cf85] bg-[#fff8ea] px-4 text-[13.5px] font-bold text-hanok-brown active:scale-95"
    >
      <span aria-hidden="true">💬</span>
      <span>운세 말고 고민이 있어? 도리에게 바로 물어봐 · {FREE_DAILY_LINE}</span>
    </button>
  );
}
