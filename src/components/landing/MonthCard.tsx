"use client";

import { useRouter } from "next/navigation";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { saveChatCtx, type ChatCtx } from "@/lib/chatContext";
import { concernLabel } from "@/lib/concerns";
import { monthReport, type MonthChart } from "@/lib/daily/monthly";
import { MONTH_PICKS, pickResult, type MonthPickId } from "@/lib/daily/monthPick";
import { track } from "@/lib/track";
import { HotSticker } from "./ChatTabSticker";

const box = "rounded-[20px] border border-[#f0cf85] bg-[#fffdf6] p-3.5 text-left";

/** "이번 달 운세" 결과: 이달 점수, 주마다 흐름, 달력에 표시할 날, 지난달 비교, 상담실 버튼. */
export default function MonthCard({ chart, monthKey, chat, pick = null }: { chart: MonthChart; monthKey: string; chat: ChatCtx | null; pick?: MonthPickId | null }) {
  const r = monthReport(chart, monthKey);
  const rule = pick ? MONTH_PICKS[pick] : null;
  const picked = pick ? pickResult(chart, monthKey, pick) : null;
  const router = useRouter();
  const chatOn = useChatEnabled() && Boolean(chat);
  const low = Math.min(...r.weeks);
  const span = Math.max(1, Math.max(...r.weeks) - low);
  const ask = () => {
    if (!chat) return;
    track("result_top");
    saveChatCtx(chat, pick && picked ? `${r.month}월 고민은 "${concernLabel(pick)}"이야. 좋은 날은 ${picked.good.day}일, 조심할 날은 ${picked.care.day}일로 나왔어. 어떻게 하면 좋을까?` : `${r.month}월 운세에서 ${r.bestWeek + 1}주차가 제일 좋고 ${r.month}월 ${r.care.day}일은 조심하라고 나왔어. 이 달을 어떻게 보내면 좋을까?`);
    router.push("/chat");
  };
  return (
    <div data-testid="month-card" className="space-y-3">
      <section aria-label="이달 점수" className={`${box} flex items-center gap-3`}>
        <div className="grid h-[78px] w-[78px] shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe9a8,#f0ae2e)] text-[#4a2a0c] shadow-[0_3px_0_#c9861a,inset_0_0_0_3px_rgba(255,255,255,.55)]">
          <div className="text-center leading-none">
            <b data-testid="month-score" className="text-[28px]">{r.score}</b>
            <div className="mt-0.5 text-[10px] font-extrabold">이달 점수</div>
          </div>
        </div>
        <p data-testid="month-line" className="text-[15px] font-extrabold leading-[1.5] text-[#3a2412] [word-break:keep-all]">{r.line}</p>
      </section>

      <section aria-label="주마다 흐름" className={box}>
        <p className="text-[13px] font-extrabold text-[#a8641a]">주마다 흐름</p>
        <div className="mt-2 grid grid-cols-4 items-end gap-2">
          {r.weeks.map((n, i) => (
            <div key={i} className="text-center">
              <b className="text-[13px] text-[#3a2412]">{n}</b>
              <div className={`mt-1 rounded-t-[10px] ${i === r.bestWeek ? "bg-gradient-to-b from-[#ffc65a] to-[#f09a2b]" : "bg-[#f8e3b5]"}`} style={{ height: `${32 + Math.round(((n - low) / span) * 30)}px` }} />
              <p className="mt-1 text-[12px] font-bold text-[#6b5233]">{i + 1}주</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="달력에 표시해 둘 날" className={box}>
        <p className="text-[13px] font-extrabold text-[#a8641a]">달력에 표시해 둘 날</p>
        {[...r.good.map((g) => ({ ...g, tag: "좋은 날", bg: "bg-[#e6f0d8]" })), { ...r.care, tag: "조심", bg: "bg-[#fde3d3]" }].map((d) => (
          <div key={d.day} className="mt-2 flex items-start gap-2">
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-[#7a4a14] ${d.bg}`}>{d.tag}</span>
            <span className="text-[13px] font-semibold leading-normal text-[#3a2412] [word-break:keep-all]">
              {r.month}월 {d.day}일 · {d.act}
            </span>
          </div>
        ))}
      </section>

      {pick && rule && picked && (
        <section data-testid="month-pick" aria-label="네가 고른 고민" className="rounded-[20px] border-2 border-[#f09a2b] bg-[#fffdf6] p-3.5 text-left">
          <p className="text-[13px] font-extrabold text-[#a8641a]">네가 고른 고민 · {rule.short}</p>
          <p className="mt-1 text-[13.5px] font-bold text-[#3a2412] [word-break:keep-all]">{picked.line}</p>
          {[{ ...picked.good, tag: "좋은 날", bg: "bg-[#e6f0d8]" }, { ...picked.care, tag: "조심", bg: "bg-[#fde3d3]" }].map((d) => (
            <div key={d.tag} className="mt-2 flex items-start gap-2">
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-[#7a4a14] ${d.bg}`}>{d.tag}</span>
              <span className="text-[13px] font-semibold leading-normal text-[#3a2412] [word-break:keep-all]">
                {r.month}월 {d.day}일 · {d.act}
              </span>
            </div>
          ))}
        </section>
      )}

      <p data-testid="month-compare" className={`${box} text-[12.5px] font-bold text-[#6b5233] [word-break:keep-all]`}>
        {r.prevMonth}월보다{" "}
        <span className={r.diff > 0 ? "text-[#c2410c]" : r.diff < 0 ? "text-[#2f6fb0]" : ""}>{r.diff > 0 ? `▲${r.diff}` : r.diff < 0 ? `▼${-r.diff}` : "그대로"}</span> · {r.nextMonth}월 운세는 {r.month}월 25일에 열려
      </p>

      {chatOn && (
        <div className="relative pt-2">
          <button type="button" data-testid="month-chat" onClick={ask} className="chat-shine min-h-[50px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] px-4 text-[15px] font-bold text-[#4a2a0c] shadow-[0_6px_16px_rgba(240,154,43,0.45)] active:scale-95">
            {rule ? `이 고민, ${rule.who}에게 물어보기` : "이 달 흐름, 도리에게 물어보기"}
          </button>
          <HotSticker className="-left-1.5 -top-[8px]" />
        </div>
      )}
    </div>
  );
}
