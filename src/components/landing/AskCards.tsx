"use client";

import { DAILY_QUESTIONS } from "@/lib/chatQuestions";

/** 오늘의 한마디 뒤에 나오는 추천 질문 3개. 아이콘·제목·"물어보기" 알약이 있는 세 칸 카드예요. (첫 카드는 금색으로 떠올라 반짝여요) */
const META: readonly { icon: string; title: string; short: string }[] = [
  { icon: "💼", title: "일·공부", short: "일이나 공부는 어떻게 풀어 가면 좋아?" },
  { icon: "🤝", title: "사람 사이", short: "사람들 사이에서 마음가짐은?" },
  { icon: "🌈", title: "기분 좋은 하루", short: "기분 좋게 보내는 작은 방법은?" },
];

export default function AskCards({ onPick }: { /** 눌린 카드의 전체 질문 문장 */ onPick: (q: string) => void }) {
  return (
    <div data-testid="ask-buttons" className="flex items-stretch gap-2 pt-4">
      {DAILY_QUESTIONS.map((q, i) => {
        const m = META[i];
        const hot = i === 0;
        return (
          <button
            key={q}
            type="button"
            aria-label={q}
            onClick={() => onPick(q)}
            className={`relative flex min-w-0 flex-1 flex-col items-center rounded-[22px] border-2 px-2 pb-3 pt-3.5 text-center transition active:scale-[0.97] ${
              hot ? "chat-shine -translate-y-1 border-[#fff0c4] bg-gradient-to-b from-[#ffd77a] to-[#f4a93a] shadow-[0_8px_20px_rgba(244,169,58,0.5)]" : "border-[#f3d9a4] bg-[#fff8ea]"
            }`}
          >
            {hot && <span aria-hidden="true" className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-[#e2552f] px-2.5 py-0.5 text-[11px] font-black text-white">HOT</span>}
            <span aria-hidden="true" className="text-[34px] leading-none">{m.icon}</span>
            <span className="mt-1.5 text-[13.5px] font-black text-[#3a2412] [word-break:keep-all]">{m.title}</span>
            <span className="mt-1 min-h-[3.1em] text-[11.5px] font-semibold leading-[1.35] text-[#6b4a24] [word-break:keep-all]">{m.short}</span>
            <span aria-hidden="true" className={`mt-2 rounded-full px-3 py-1 text-[12px] font-black ${hot ? "bg-white text-[#c8741a]" : "bg-[#f4a93a] text-white"}`}>물어보기</span>
          </button>
        );
      })}
    </div>
  );
}
