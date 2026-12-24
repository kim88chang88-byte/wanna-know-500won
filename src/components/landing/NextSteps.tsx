"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AskButtons from "@/components/chat/AskButtons";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { saveChatCtx, type ChatCtx } from "@/lib/chatContext";
import { resultQuestions } from "@/lib/chatQuestions";
import { track } from "@/lib/track";
import { PREMIUM_PRICE_LABEL } from "@/lib/trialNotice";
import { upsellFor } from "@/lib/upsell";
import DoriIcon from "./DoriIcon";

/**
 * 500원 풀이 끝의 '다음 이야기' 두 갈래: 추천 질문을 골라 상담실에서 바로 답 듣기(크게) / 프리미엄으로 한 권 받기(보조).
 * 상담실이 열려 있지 않은 계정에는 프리미엄 안내만 보여요. 압박하는 말은 쓰지 않아요.
 */
export default function NextSteps({ fortune, chat }: { fortune: string; /** 상담실로 들고 갈 풀이. 없으면 프리미엄 안내만 보여요 */ chat: ChatCtx | null }) {
  const chatOn = useChatEnabled() && Boolean(chat);
  const router = useRouter();
  const u = upsellFor(fortune);
  const ask = resultQuestions(fortune);
  const go = (q?: string) => {
    if (!chat) return;
    track(q ? "result_ask" : "result_chat");
    saveChatCtx(chat, q);
    router.push("/chat");
  };
  return (
    <section data-testid="next-steps" aria-label="이어지는 이야기" className="mt-6 rounded-2xl border border-hanok-line bg-gradient-to-b from-hanok-cream to-hanok-sand/60 px-4 py-4">
      <p className="text-center text-[15px] font-bold text-hanok-ink"><DoriIcon small />{chatOn ? `이 ${ask.name}에서 뭐가 더 궁금해?` : "이 이야기, 더 이어서 들려줄 수 있어"}</p>
      {chatOn && (
        <div data-testid="next-chat" className="mt-4 text-center">
          <AskButtons questions={ask.questions} onPick={go} />
          <button type="button" data-testid="next-chat-free" onClick={() => go()} className="mt-1 min-h-[44px] px-4 text-[13px] font-bold text-hanok-brown underline underline-offset-4">
            직접 물어보기
          </button>
          <p className="text-xs text-hanok-muted">누르면 상담실에서 바로 답해 줄게. 한 달 5번 무료야.</p>
        </div>
      )}
      <div data-testid="next-premium" className={chatOn ? "mt-4 border-t border-hanok-line/70 pt-3.5" : "mt-3"}>
        <p className="text-[13px] font-bold text-hanok-ink">{u.title}에는 이런 이야기가 더 있어</p>
        <ul className="mt-2 space-y-1.5 text-[13px] text-hanok-text">
          {u.hooks.map((h) => (
            <li key={h} className="flex gap-2"><span aria-hidden="true">✦</span><span>{h}</span></li>
          ))}
        </ul>
        <Link
          href="/premium"
          onClick={() => track("result_premium")}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-full border border-hanok-line bg-hanok-cream px-4 py-2 text-[13px] font-bold text-hanok-brown hover:bg-hanok-sand active:scale-[0.98]"
        >
          프리미엄 한 권 미리보기 · {PREMIUM_PRICE_LABEL}
        </Link>
      </div>
    </section>
  );
}
