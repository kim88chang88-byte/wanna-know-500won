"use client";

import { useEffect, useRef } from "react";
import { dayKey, getBrowserStorage } from "@/lib/drawCounter";
import { dwellBucket, saveResume, scrollStep, type ReadStat } from "@/lib/premiumRead";

function send(stat: ReadStat) {
  try {
    void fetch("/api/premium/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(stat), keepalive: true }).catch(() => undefined);
  } catch {
    /* 기록 실패는 화면에 영향이 없어요 */
  }
}

/** 이어 읽기 버튼을 눌렀을 때 한 번 남겨요 */
export function trackResume(chapter: number) {
  send({ kind: "resume", chapter, bucket: 0 });
}

/**
 * 사주서를 읽는 동안 '어느 쪽을 열었나·얼마나 내려 읽었나·얼마나 머물렀나'를 익명 건수로 남겨요.
 * 화면이 보일 때만 머문 시간을 세고, 누가 읽는지는 보내지 않아요. 쪽 번호는 잠긴 미리보기 쪽이면 보내지 않아요.
 */
export function useReadTracking(pageNo: number | null, totalPages: number, locked: boolean) {
  const opened = useRef(false);
  const seenView = useRef(new Set<number>());
  const scrollSent = useRef(new Set<string>());
  const completed = useRef(false);
  const dwell = useRef({ ms: 0, since: 0, no: 0 });

  const flush = () => {
    const d = dwell.current;
    if (d.since) {
      d.ms += Date.now() - d.since;
      d.since = 0;
    }
    const b = dwellBucket(d.ms / 1000);
    if (b > 0 && d.no > 0) send({ kind: "dwell", chapter: d.no, bucket: b });
    d.ms = 0;
  };

  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      send({ kind: "open", chapter: 0, bucket: 0 });
    }
  }, []);

  useEffect(() => {
    if (!pageNo || locked) return;
    if (!seenView.current.has(pageNo)) {
      seenView.current.add(pageNo);
      send({ kind: "view", chapter: pageNo, bucket: 0 });
    }
    saveResume(getBrowserStorage(), pageNo, dayKey(new Date()));
    dwell.current = { ms: 0, since: document.visibilityState === "visible" ? Date.now() : 0, no: pageNo };
    const onVis = () => {
      const d = dwell.current;
      if (document.visibilityState === "hidden" && d.since) {
        d.ms += Date.now() - d.since;
        d.since = 0;
      } else if (document.visibilityState === "visible" && !d.since) d.since = Date.now();
    };
    const onScroll = () => {
      const el = document.querySelector<HTMLElement>('[data-testid="book-page"]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      // 쪽 글이 화면 아래 끝까지 얼마나 지나갔는지(0~1): 글 맨 아래가 화면 아래에 닿으면 100%
      const seen = window.innerHeight - r.top;
      const progress = r.height <= 0 ? 1 : seen / r.height;
      const step = scrollStep(progress);
      if (!step) return;
      for (const s of [25, 50, 75, 100] as const) {
        const key = `${pageNo}:${s}`;
        if (s <= step && !scrollSent.current.has(key)) {
          scrollSent.current.add(key);
          send({ kind: "scroll", chapter: pageNo, bucket: s });
          if (s === 100 && pageNo === totalPages && !completed.current) {
            completed.current = true;
            send({ kind: "complete", chapter: 0, bucket: 0 });
          }
        }
      }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", flush);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNo, totalPages, locked]);
}
