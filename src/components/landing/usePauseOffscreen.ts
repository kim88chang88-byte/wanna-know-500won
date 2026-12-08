"use client";

import { useEffect, type RefObject } from "react";

/** 화면 밖으로 나간 영상은 멈추고, 다시 보이면 이어서 재생해요 (스크롤이 가벼워져요). */
export function usePauseOffscreen(ref: RefObject<HTMLVideoElement | null>, enabled = true) {
  useEffect(() => {
    const v = ref.current;
    if (!enabled || !v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) void v.play().catch(() => undefined);
        else v.pause();
      },
      { threshold: 0.01 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [ref, enabled]);
}
