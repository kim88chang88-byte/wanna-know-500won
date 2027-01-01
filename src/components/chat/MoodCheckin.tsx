"use client";

import { useEffect, useState } from "react";
import { getBrowserStorage } from "@/lib/drawCounter";
import { MOODS, moodGreeting, saveMood, shouldAskMood, type MoodLevel } from "@/lib/chatMood";

/** 도란톡 입장 시 오늘 기분 체크인: 이모지 5단계 + 건너뛰기. 하루에 한 번만 보여요. */
export default function MoodCheckin() {
  const [show, setShow] = useState(false);
  const [picked, setPicked] = useState<MoodLevel | null>(null);

  useEffect(() => {
    setShow(shouldAskMood(getBrowserStorage()));
  }, []);

  if (!show) return null;
  const choose = (level: MoodLevel | null) => {
    saveMood(getBrowserStorage(), level);
    if (level === null) setShow(false);
    else setPicked(level);
  };

  if (picked !== null) {
    return (
      <section data-testid="mood-checkin-done" className="mx-4 mt-3 rounded-2xl border border-amber-300 bg-hanok-sand px-3.5 py-3 text-[13px] leading-relaxed text-hanok-ink shadow-sm" role="status">
        <p>{moodGreeting(picked, "도리")}</p>
        <button type="button" onClick={() => setShow(false)} className="mt-1.5 text-[12px] font-bold text-hanok-brown underline">
          알겠어
        </button>
      </section>
    );
  }

  return (
    <section data-testid="mood-checkin" aria-label="오늘 기분 고르기" className="mx-4 mt-3 rounded-2xl border border-amber-300 bg-hanok-sand px-3.5 py-3 shadow-sm">
      <p className="text-[13px] font-bold text-hanok-ink">오늘 기분은 어때?</p>
      <div className="mt-2 flex justify-between gap-1" role="group" aria-label="기분 5단계">
        {MOODS.map((m) => (
          <button
            key={m.level}
            type="button"
            data-testid={`mood-${m.level}`}
            onClick={() => choose(m.level)}
            aria-label={m.label}
            className="flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border border-amber-300 bg-hanok-cream text-[22px] leading-none active:scale-95"
          >
            <span aria-hidden="true">{m.emoji}</span>
            <span className="text-[10px] font-bold text-hanok-muted">{m.label}</span>
          </button>
        ))}
      </div>
      <button type="button" data-testid="mood-skip" onClick={() => choose(null)} className="mt-2 text-[12px] font-bold text-hanok-muted underline">
        건너뛰기
      </button>
    </section>
  );
}
