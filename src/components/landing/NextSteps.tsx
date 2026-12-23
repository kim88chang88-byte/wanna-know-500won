"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { track } from "@/lib/track";
import { PREMIUM_PRICE_LABEL } from "@/lib/trialNotice";
import { upsellFor } from "@/lib/upsell";
import DoriIcon from "./DoriIcon";

/**
 * 500원 풀이 끝의 '다음 이야기' 두 갈래: 상담실에서 더 물어보기(크게) / 프리미엄으로 한 권 받기(보조).
 * 상담실이 열려 있지 않은 계정에는 프리미엄 안내만 보여요. 압박하는 말은 쓰지 않아요.
 */
export default function NextSteps({ fortune, chat }: { fortune: string; /** 상담실 입구 버튼 (ChatEntry) */ chat: ReactNode }) {
  const chatOn = useChatEnabled() && Boolean(chat);
  const u = upsellFor(fortune);
  return (
    <section data-testid="next-steps" aria-label="이어지는 이야기" className="mt-6 rounded-2xl border border-hanok-line bg-gradient-to-b from-hanok-cream to-hanok-sand/60 px-4 py-4">
      <p className="text-center text-[15px] font-bold text-hanok-ink"><DoriIcon small />{chatOn ? "읽다가 더 궁금한 게 생겼어?" : "이 이야기, 더 이어서 들려줄 수 있어"}</p>
      {chatOn && (
        <div data-testid="next-chat" className="mt-3 text-center">
          {chat}
          <p className="mt-1.5 text-xs text-hanok-muted">방금 본 풀이를 기억하고 있어. 풀이마다 한 달에 5번까지 무료야.</p>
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
