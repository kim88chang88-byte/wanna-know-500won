"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CounselorBubble, SceneArt, UserBubble } from "@/components/chat/ChatApp";
import { roomCharacter } from "@/lib/chatRooms";
import { saveTaste, TASTE_KEY, tasteCtx, type Taste } from "@/lib/chatTaste";
import { getBrowserStorage } from "@/lib/drawCounter";
import { FREE_DAILY_LINE } from "@/lib/freeRules";
import { openTasteRoom } from "@/lib/tasteRoom";
import { track } from "@/lib/track";
import LoginButtons from "./LoginButtons";

/** 상담실 화면 그대로 보여 주는 맛보기. 입력창 자리에는 '이어서 물어보기' 버튼이 있어요. */
export default function ChatTaste({ taste, birthDate, onClose }: { taste: Taste; birthDate: string; onClose: () => void }) {
  const character = roomCharacter(tasteCtx(taste.topic, taste.line));
  const who = character.name;
  const router = useRouter();
  const [tap, setTap] = useState(0);
  const [done, setDone] = useState(false);
  const [login, setLogin] = useState(false);

  async function goOn() {
    track("lp_taste_login");
    track("lp_chat");
    const loggedIn = await fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ loggedIn?: boolean }>)
      .then((d) => d.loggedIn === true)
      .catch(() => false);
    if (loggedIn) {
      openTasteRoom(taste);
      router.push("/chat");
      return;
    }
    saveTaste(getBrowserStorage(), taste, birthDate);
    setLogin(true);
  }

  const closeLogin = () => {
    try {
      getBrowserStorage()?.removeItem?.(TASTE_KEY);
    } catch {
      /* 무시 */
    }
    setLogin(false);
  };

  return (
    <div data-testid="chat-taste" role="dialog" aria-modal="true" aria-label="상담실 맛보기" className="fixed inset-0 z-[90] mx-auto flex max-w-[34rem] flex-col overflow-hidden bg-hanok-cream">
      <div
        className="relative min-h-0 flex-1 overflow-hidden bg-[#2a1a0e]"
        onClick={(e) => {
          if (!(e.target instanceof Element && e.target.closest("button, a, input"))) setTap((t) => t + 1);
        }}
      >
        <SceneArt src={character.scene} alt={`${who} 상담가`} />
        <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-3">
          <button type="button" onClick={onClose} aria-label="맛보기 닫기" className="grid h-9 w-9 place-items-center rounded-full bg-hanok-cream/90 text-xl text-hanok-text shadow active:scale-95">
            ‹
          </button>
          <p className="font-cute whitespace-nowrap rounded-full bg-hanok-cream/90 px-3 py-1.5 text-[13px] text-hanok-ink shadow">{who}와 상담</p>
          <span className="flex-1" />
          <span className="whitespace-nowrap rounded-full bg-[#1f2f55] px-3 py-1.5 text-[12px] font-extrabold text-white shadow">상담실 맛보기</span>
        </div>
        <CounselorBubble who={who} prevQ={null} text={taste.answer} emoji={null} memo={null} fresh typingOn tap={tap} onDone={() => setDone(true)} sticker={null} error={false} actions={null} cards={null} />
        <UserBubble text={taste.question} />
      </div>
      <div className="min-h-[108px] border-t border-hanok-line bg-hanok-cream px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] text-center">
        {done ? (
          <>
            <button type="button" data-testid="taste-continue" onClick={goOn} className="w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] py-2.5 text-[17px] font-extrabold text-[#4a2a0c] shadow-[0_6px_16px_rgba(240,154,43,0.45)] active:scale-95">
              이어서 물어보기
              <span className="block text-[12px] font-bold">로그인하면 {FREE_DAILY_LINE}</span>
            </button>
            <p className="mt-2 text-[11.5px] text-hanok-muted">맛보기 답은 사주 계산으로 만든 짧은 풀이야</p>
          </>
        ) : (
          <p className="pt-7 text-[13px] font-bold text-hanok-muted">말풍선을 눌러 이어서 읽어 봐</p>
        )}
      </div>
      {login && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45" onClick={closeLogin}>
          <div data-testid="taste-login" onClick={(e) => e.stopPropagation()} className="w-full max-w-[480px] rounded-t-3xl bg-hanok-cream px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-5">
            <p className="mb-3 text-center text-[15px] font-bold text-hanok-ink">로그인하면 이 대화 그대로 {who}한테 이어서 물어볼 수 있어</p>
            <LoginButtons className="flex flex-col gap-2.5" />
          </div>
        </div>
      )}
    </div>
  );
}
