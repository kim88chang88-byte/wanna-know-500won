"use client";

import { useRouter } from "next/navigation";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { saveChatCtx, type ChatCtx } from "@/lib/chatContext";
import type { MonthChart } from "@/lib/daily/monthly";
import { SITUATIONS, situationResult, type SituationKey } from "@/lib/daily/situation";
import { dayLabel } from "@/lib/daily/topicToday";
import { track } from "@/lib/track";
import { HotSticker } from "./ChatTabSticker";

const box = "rounded-[20px] border border-[#f0cf85] bg-[#fffdf6] p-3.5 text-left";

/** "상황 골라 뽑기" 결과: 오늘 점수와 답, 좋은 때·조심·한마디, 가까운 좋은 날, 상담실 버튼. */
export default function SituationCard({ chart, situation, dayKey, chat }: { chart: MonthChart; situation: SituationKey; dayKey: string; chat: ChatCtx | null }) {
  const s = SITUATIONS[situation];
  const r = situationResult(chart, situation, dayKey);
  const router = useRouter();
  const chatOn = useChatEnabled() && Boolean(chat);
  const ask = () => {
    if (!chat) return;
    track("result_top");
    saveChatCtx(chat, `“${s.question}” 뽑기에서 ${dayLabel(dayKey)} 점수가 ${r.score}점이고 "${r.verdict}"라고 나왔어. 내 상황에서는 어떻게 하면 좋을까?`);
    router.push("/chat");
  };
  return (
    <div data-testid="situation-card" className="space-y-3">
      <section aria-label="오늘의 답" className={box}>
        <div className="flex items-center gap-3">
          <div className="grid h-[78px] w-[78px] shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe9a8,#f0ae2e)] text-[#4a2a0c] shadow-[0_3px_0_#c9861a,inset_0_0_0_3px_rgba(255,255,255,.55)]">
            <div className="text-center leading-none">
              <b data-testid="situation-score" className="text-[28px]">{r.score}</b>
              <div className="mt-0.5 text-[10px] font-extrabold">오늘 점수</div>
            </div>
          </div>
          <p data-testid="situation-verdict" className="text-[15px] font-extrabold leading-[1.5] text-[#3a2412] [word-break:keep-all]">{r.verdict}</p>
        </div>
        {([["좋은 때", "bg-[#e6f0d8]", r.good], ["조심", "bg-[#fde3d3]", r.care], ["한마디", "bg-[#e3ecfb]", r.say]] as const).map(([tag, bg, text]) => (
          <div key={tag} className="mt-2.5 flex items-start gap-2">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-[#7a4a14] ${bg}`}>{tag}</span>
            <span className="text-[13px] font-semibold leading-normal text-[#3a2412] [word-break:keep-all]">{text}</span>
          </div>
        ))}
      </section>

      <section aria-label="가까운 좋은 날" className={box}>
        <p className="text-[13px] font-extrabold text-[#a8641a]">가까운 좋은 날</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {r.nextDays.map((d) => (
            <p key={`${d.month}-${d.day}`} className="rounded-xl bg-[#fdf0cf] py-2.5 text-center text-[13px] font-extrabold text-[#3a2412]">
              {d.month}/{d.day} · {d.score}점
            </p>
          ))}
        </div>
      </section>

      {chatOn && (
        <div className="relative pt-2">
          <button type="button" data-testid="situation-chat" onClick={ask} className="chat-shine min-h-[50px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 text-[15px] font-bold text-[#4a2a0c] shadow-[0_6px_16px_rgba(240,154,43,0.45)] active:scale-95">
            {s.chatLabel}
          </button>
          <HotSticker className="-left-1.5 -top-[8px]" />
        </div>
      )}
    </div>
  );
}
