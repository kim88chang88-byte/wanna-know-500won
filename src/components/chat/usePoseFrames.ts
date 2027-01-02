"use client";

import { useEffect, useState } from "react";
import { ANSWER_CYCLES, FRAME_MS, PHASE_MAX_CYCLES } from "@/lib/ai/poses";

/**
 * 미세 애니메이션: frames(한 바퀴 분량)를 0.2초 간격으로 돌려요.
 * - phase(듣는 중·생각 중): 그 단계가 끝날 때까지(최대 PHASE_MAX_CYCLES 바퀴)
 * - 답 자세: ANSWER_CYCLES 바퀴만 돌고 끝나면 done=true (호출한 쪽이 기본 자세로 돌려요)
 * key 가 바뀌면 처음부터 다시 돌아요. frames 가 null 이면 아무것도 하지 않아요.
 */
export function usePoseFrames(frames: string[] | null, key: string, phase: boolean): { frame: string | null; done: boolean; fading: boolean } {
  const [tick, setTick] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const len = frames?.length ?? 0;
  const max = (phase ? PHASE_MAX_CYCLES : ANSWER_CYCLES) * len;

  useEffect(() => {
    setTick(0);
    setDone(false);
    setGone(false);
    if (!frames || len === 0) return;
    for (const src of new Set(frames)) new window.Image().src = src; // 미리 받아 둬서 끊기지 않게
    const t = window.setInterval(() => {
      setTick((n) => {
        if (n + 1 >= max) {
          window.clearInterval(t);
          setDone(true);
          return n;
        }
        return n + 1;
      });
    }, FRAME_MS);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, len]);

  // 끝나면 프레임 그림이 서서히 사라지며 기본 자세가 드러나요(0.7초 뒤 치워요)
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setGone(true), 700);
    return () => window.clearTimeout(t);
  }, [done]);

  const frame = frames && len > 0 && !gone ? frames[tick % len] : null;
  return { frame, done, fading: done && !gone };
}
