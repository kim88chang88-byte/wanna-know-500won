"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HotSticker } from "@/components/landing/ChatTabSticker";
import { saveChatCtx, type ChatCtx } from "@/lib/chatContext";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/visitTrack";

let cached: boolean | null = null;

/** 상담방이 나에게 열려 있는지(지금은 관리자만). 한 번만 물어보고 기억해요. */
export function useChatEnabled(): boolean {
  const [on, setOn] = useState(cached === true);
  useEffect(() => {
    if (cached !== null) {
      setOn(cached);
      return;
    }
    let alive = true;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ enabled?: boolean }>)
      .then((d) => {
        cached = d.enabled === true;
        if (alive) setOn(cached);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return on;
}

/** "도리에게 이어서 묻기" 버튼: 맥락을 담아 상담방으로 가요. 열려 있지 않은 사람에게는 보이지 않아요. */
export function ChatEntry({ ctx, luxe = false, className = "", inScene = false, warm = false, hot = false, trackAs, label = "도리에게 이어서 묻기" }: { ctx: ChatCtx; luxe?: boolean; className?: string; /** 오늘 카드 말풍선 안에 넣을 때: 글자·여백을 장면 너비(cqw)에 맞춰 */ inScene?: boolean; /** 한옥 톤(호박색) 큰 버튼 */ warm?: boolean; /** HOT 스티커 붙이기 */ hot?: boolean; /** 누르면 남길 익명 행동 이름 */ trackAs?: TrackEvent; label?: string }) {
  const enabled = useChatEnabled();
  const router = useRouter();
  if (!enabled) return null;
  const button = (
    <button
      type="button"
      data-testid="chat-entry"
      onClick={() => {
        if (trackAs) track(trackAs);
        saveChatCtx(ctx);
        router.push("/chat");
      }}
      style={inScene ? { fontSize: "3cqw", padding: "2cqw 0", width: "100%" } : undefined}
      className={`rounded-full font-bold shadow-sm active:scale-95 ${inScene ? "" : warm ? "h-[48px] w-full text-[15px]" : "px-4 py-2 text-xs"} ${luxe ? "bg-[#e6c887] text-[#2a1a0e]" : warm ? "chat-shine bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-[0_6px_16px_rgba(240,154,43,0.45)]" : "bg-hanok-brown text-white"} ${className}`}
    >
      💬 {label}
    </button>
  );
  if (!hot) return button;
  return (
    <span className="relative block">
      {button}
      <HotSticker className="-left-1.5 -top-[17px]" />
    </span>
  );
}
