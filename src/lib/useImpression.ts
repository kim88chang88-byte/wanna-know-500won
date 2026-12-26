"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/visitTrack";

/** 요소가 화면에 절반 이상 보이면 '보임' 행동을 한 번만 남겨요. (같은 화면에서 중복으로 보내지 않아요) */
export function useImpression<T extends HTMLElement>(event: TrackEvent, enabled = true) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          track(event);
          io.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [event, enabled]);
  return ref;
}
