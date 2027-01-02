"use client";

import { useCallback, useEffect, useState } from "react";
import { dayKey, getBrowserStorage } from "@/lib/drawCounter";
import { readVisitDays } from "@/lib/streak";
import { currentRun, STREAK_FOR_TICKET } from "@/lib/stampReward";
import { ownsLocalStamps, STAMP_OWNER_KEY, stampLine, visibleStampDays } from "@/lib/stampSync";

interface Server {
  tag: string;
  saved: boolean;
  days: string[];
}

export interface StampView {
  text: string;
  /** 지금 모은 도장 칸 수 (0~3). 3일마다 보너스 뽑기를 받으면 다시 처음부터 채워요. */
  filled: number;
  /** 아직 계정에 저장하지 않았고 저장할 도장이 있을 때만 */
  onSave?: () => void;
  /** 이 기기에 모아 둔 도장 날짜 수 (저장 권유 카드에만 써요) */
  localCount?: number;
}

async function send(days: string[], consent: boolean): Promise<{ saved: boolean; days: string[] } | null> {
  try {
    const res = await fetch("/api/stamps", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ days, consent }) });
    const d = (await res.json().catch(() => null)) as { saved?: unknown; days?: unknown } | null;
    return res.ok && typeof d?.saved === "boolean" && Array.isArray(d.days) ? { saved: d.saved, days: d.days as string[] } : null;
  } catch {
    return null;
  }
}

function claim(tag: string) {
  try {
    getBrowserStorage()?.setItem(STAMP_OWNER_KEY, tag);
  } catch {
    /* 저장 실패는 무시 */
  }
}

/** 홈 상단의 도장 한 줄. tag 는 로그인한 계정 표식 (로그아웃이면 null). */
export function useStamps(tag: string | null): { view: StampView | null; refresh: () => void } {
  const [server, setServer] = useState<Server | null>(null);
  const [tick, setTick] = useState(0);

  /** 도장이 새로 찍혔을 때 (그리고 로그인했을 때) 다시 읽고, 저장을 켠 회원이면 올려요. */
  const sync = useCallback(async (who: string) => {
    const st = getBrowserStorage();
    const owned = ownsLocalStamps(st, who);
    const local = readVisitDays(st);
    const today = dayKey(new Date());
    // 다른 계정이 쓰던 기기라면 지난 기록은 빼고 오늘 것만
    // 저장을 켠 회원인지 먼저 확인하고(날짜는 안 보내요), 켠 경우에만 올려요.
    let d = await send([], false);
    if (!d) return;
    if (d.saved) d = (await send(owned ? local : local.filter((x) => x === today), false)) ?? d;
    if (d.saved && owned) claim(who);
    setServer({ tag: who, ...d });
  }, []);

  useEffect(() => {
    if (tag) void sync(tag);
    else setServer(null);
  }, [tag, sync]);

  const refresh = useCallback(() => {
    setTick((n) => n + 1);
    if (tag) void sync(tag);
  }, [tag, sync]);

  const [view, setView] = useState<StampView | null>(null);
  useEffect(() => {
    if (!tag) {
      setView(null);
      return;
    }
    const st = getBrowserStorage();
    const mine = server?.tag === tag ? server : null;
    const local = readVisitDays(st);
    const days = visibleStampDays(mine?.saved === true, mine?.days ?? [], local, ownsLocalStamps(st, tag));
    const onSave =
      mine && !mine.saved && local.length > 0
        ? () => {
            void send(local, true).then((d) => {
              if (!d) return;
              claim(tag);
              setServer({ tag, ...d });
            });
          }
        : undefined;
    const today = dayKey(new Date());
    const len = currentRun(days, today).length;
    const filled = len === 0 ? 0 : ((len - 1) % STREAK_FOR_TICKET) + 1;
    setView({ text: stampLine(days, today), filled, onSave, localCount: local.length });
  }, [tag, server, tick]);

  return { view, refresh };
}
