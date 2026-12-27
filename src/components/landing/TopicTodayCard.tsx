"use client";

import { useEffect, useState } from "react";
import { dayLabel, rememberDay, TODAY_SCORE_NAME, TODAY_TOPIC_NAME, todayStatement, topicToday, type TodayTopic } from "@/lib/daily/topicToday";
import { getBrowserStorage } from "@/lib/drawCounter";
import type { BirthInput, SajuChart } from "@/lib/saju/types";

/** 500원 풀이 맨 위의 "오늘" 카드: 날마다 바뀌는 점수·조심할 것·할 일, 그리고 지난번에 본 날과의 비교. */
export default function TopicTodayCard({ chart, birth, topic, dayKey }: { chart: SajuChart; birth: BirthInput; topic: TodayTopic; dayKey: string }) {
  const now = topicToday(chart, birth.gender, topic, dayKey);
  const person = [birth.year, birth.month, birth.day, birth.hour ?? "-", birth.minute ?? "-", birth.calendar, birth.isLeapMonth ? 1 : 0, birth.gender].join("|");
  const [prevDay, setPrevDay] = useState<string | null>(null);
  useEffect(() => {
    setPrevDay(rememberDay(getBrowserStorage(), person, topic, dayKey));
  }, [person, topic, dayKey]);
  const prev = prevDay ? topicToday(chart, birth.gender, topic, prevDay) : null;
  const st = todayStatement(now, TODAY_TOPIC_NAME[topic], dayKey);
  const diff = prev ? now.score - prev.score : 0;
  return (
    <section data-testid="topic-today" aria-label="오늘의 운세" className="mb-4 rounded-[20px] border-2 border-[#f0cf85] bg-[#fffdf6] p-3.5 text-left shadow-[0_4px_14px_rgba(120,80,20,0.1)]">
      <p className="text-[11.5px] font-extrabold text-[#a8641a]">오늘 일진 {now.ganzhi} · 날마다 바뀌어</p>
      <div className="mt-2.5 flex items-center gap-3">
        <div className="grid h-[74px] w-[74px] shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe9a8,#f0ae2e)] text-[#4a2a0c] shadow-[0_3px_0_#c9861a,inset_0_0_0_3px_rgba(255,255,255,.55)]">
          <div className="text-center leading-none">
            <b data-testid="topic-today-score" className="text-[26px]">{now.score}</b>
            <div className="mt-0.5 text-[9px] font-extrabold">{TODAY_SCORE_NAME[topic]}</div>
          </div>
        </div>
        <div data-testid="topic-today-statement" className="text-[14.5px] font-extrabold leading-[1.5] text-[#3a2412] [word-break:keep-all]">
          <p>
            {st.intro} {st.element && <span style={{ color: st.element.color }}>{st.element.label}</span>}
            {st.rest}
          </p>
          <p className="mt-1">{st.action}</p>
        </div>
      </div>
      {([["조심", "bg-[#fde3d3]", now.caution]] as const).map(([tag, bg, text]) => (
        <div key={tag} className="mt-2 flex items-start gap-2">
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold text-[#7a4a14] ${bg}`}>{tag}</span>
          <span className="text-[13px] font-semibold leading-normal text-[#3a2412] [word-break:keep-all]">{text}</span>
        </div>
      ))}
      <div data-testid="topic-today-compare" className="mt-3 border-t border-dashed border-[#f0cf85] pt-2.5 text-[12.5px] font-bold text-[#6b5233]">
        {prev && prevDay ? (
          <>
            <p>
              지난번({dayLabel(prevDay)}) <b>{prev.score}점</b> → 오늘 <b>{now.score}점</b>{" "}
              <span className={diff > 0 ? "text-[#c2410c]" : diff < 0 ? "text-[#2f6fb0]" : ""}>{diff > 0 ? `▲${diff}` : diff < 0 ? `▼${-diff}` : "그대로"}</span>
            </p>
            <p className="mt-0.5 text-[12px] font-semibold">
              그날은 “{prev.keyword}”, 오늘은 “{now.keyword}”
            </p>
          </>
        ) : (
          <p>다른 날 다시 뽑으면 오늘 점수와 비교해 줄게.</p>
        )}
      </div>
    </section>
  );
}
