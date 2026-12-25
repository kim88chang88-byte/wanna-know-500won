"use client";

import { DoriOnButton, HotSticker } from "@/components/landing/ChatTabSticker";

/**
 * 추천 질문 버튼 묶음: 첫 질문만 호박색으로 반짝이고 나머지는 차분한 크림색이에요.
 * dori: 상담실 밖에서 상담실로 데려가는 자리에서만, 첫 질문을 도리가 안고 가리켜요. (위로 47px을 비워 두세요)
 * (움직임 줄이기 설정이면 반짝이지 않아요)
 */
export default function AskButtons({ questions, onPick, dori = false }: { questions: readonly string[]; onPick: (q: string) => void; dori?: boolean }) {
  return (
    <div data-testid="ask-buttons" className="flex flex-col gap-2">
      {questions.map((q, i) => (
        <span key={q} className="relative block">
          <button
            type="button"
            onClick={() => onPick(q)}
            className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[18px] py-2.5 pl-4 text-left text-[14.5px] font-bold leading-snug text-[#4a2a0c] transition [word-break:keep-all] active:scale-[0.98] ${dori && i === 0 ? "pr-[50px]" : "pr-4"} ${i === 0 ? "chat-shine bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] shadow-[0_4px_12px_rgba(240,154,43,0.35)]" : "border border-[#f0cf85] bg-[#fffdf6]"}`}
          >
            <span>{q}</span>
            {!(dori && i === 0) && <span aria-hidden="true">›</span>}
          </button>
          {i === 0 && dori && (
            <>
              <HotSticker className="-left-2 -top-[17px]" />
              <DoriOnButton className="right-1.5" onClick={() => onPick(q)} />
            </>
          )}
          {i === 0 && !dori && (
            <>
              <i aria-hidden="true" className="chat-twinkle right-2.5 -top-2.5 text-[15px]">✦</i>
              <i aria-hidden="true" className="chat-twinkle -top-2 left-1 text-[11px]" style={{ animationDelay: "-0.8s" }}>✦</i>
            </>
          )}
        </span>
      ))}
    </div>
  );
}
