"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { saveChatCtx } from "@/lib/chatContext";
import { closeFollowup, pickFollowup } from "@/lib/chatFollowup";
import { loadRooms, roomCharacter, type ChatRoom } from "@/lib/chatRooms";
import { getBrowserStorage } from "@/lib/drawCounter";
import { track } from "@/lib/track";
import { useImpression } from "@/lib/useImpression";
import { HotSticker } from "./ChatTabSticker";

/** 홈: 며칠 전 상담의 안부를 묻는 카드. 물어본 글은 보이지 않고 주제만 보여요. */
export default function HomeChatFollowup() {
  const enabled = useChatEnabled();
  const router = useRouter();
  const [pick, setPick] = useState<{ room: ChatRoom; days: number } | null>(null);
  const viewRef = useImpression<HTMLElement>("home_follow_view", Boolean(pick));
  useEffect(() => {
    const st = getBrowserStorage();
    setPick(pickFollowup(loadRooms(st), st));
  }, []);
  if (!enabled || !pick) return null;
  const { room, days } = pick;
  const c = roomCharacter(room.ctx);
  const close = () => {
    track("home_follow_close");
    closeFollowup(getBrowserStorage(), room);
    setPick(null);
  };
  return (
    <section ref={viewRef} data-testid="home-chat-followup" aria-label="지난 상담 안부" className="relative mb-4 rounded-[22px] border border-[#f0cf85] bg-[#fff8ea] px-3.5 pb-3.5 pt-3.5 shadow-[0_4px_16px_rgba(120,80,20,0.12)]">
      <button type="button" aria-label="안부 카드 닫기" onClick={close} className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-[15px] text-[#8a6a42]">
        ✕
      </button>
      <div className="flex items-center gap-3 pr-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.img} alt="" draggable={false} className="h-[62px] w-[58px] shrink-0 object-contain" />
        <div className="min-w-0">
          <p className="truncate text-[12px] font-bold text-hanok-brown">
            {c.name} · {days}일 전 {room.chip} 상담
          </p>
          <p className="mt-0.5 font-cute text-[18px] leading-[1.3] text-hanok-ink">
            그 뒤로 어떻게 지냈어?
            <br />
            소식 들려줘!
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="relative grid">
          <button
            type="button"
            data-testid="followup-continue"
            onClick={() => {
              track("home_follow");
              track("home_follow_go");
              closeFollowup(getBrowserStorage(), room);
              saveChatCtx(room.ctx, undefined, true);
              router.push("/chat");
            }}
            className="chat-shine min-h-[44px] rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[13.5px] font-bold text-[#4a2a0c] active:scale-95"
          >
            이어서 얘기하기
          </button>
          <HotSticker className="-left-2 -top-[15px]" />
        </div>
        <button
          type="button"
          onClick={() => {
            track("home_follow");
            track("home_follow_new");
            closeFollowup(getBrowserStorage(), room);
            router.push("/chat");
          }}
          className="min-h-[44px] rounded-full border border-[#f0cf85] bg-[#fffdf6] text-[13.5px] font-bold text-[#4a2a0c] active:scale-95"
        >
          다른 거 물어보기
        </button>
      </div>
    </section>
  );
}
