/*
 * 도장을 계정에 저장(선택)할 때 쓰는 계산. 저장을 켜지 않으면 도장은 지금처럼 이 브라우저에만 남아요.
 * 보너스 뽑기 지급은 여기서 건드리지 않아요. (lib/stampReward: 이 기기의 도장 기준)
 */
import type { StorageLike } from "./drawCounter";
import { currentRun } from "./stampReward";

/** 이 브라우저의 도장을 어느 계정에 저장했는지 (계정 표식) */
export const STAMP_OWNER_KEY = "wanna500:stamps-owner:v1";
export const MAX_STAMP_DAYS = 400;

const VALID = /^\d{4}-\d{2}-\d{2}$/;

/** 서버에 올릴 날짜를 고르기: 진짜 있는 날짜만, 오늘까지, 최근 400일 */
export function cleanStampDays(input: unknown, today: string): string[] {
  if (!Array.isArray(input)) return [];
  const floor = new Date(Date.parse(`${today}T00:00:00Z`) - MAX_STAMP_DAYS * 86_400_000).toISOString().slice(0, 10);
  const ok = input.filter((d): d is string => {
    if (typeof d !== "string" || !VALID.test(d) || d > today || d < floor) return false;
    const t = Date.parse(`${d}T00:00:00Z`);
    return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === d;
  });
  return [...new Set(ok)].sort().slice(-MAX_STAMP_DAYS);
}

/** 이 브라우저의 지난 도장이 이 계정 것으로 봐도 되는지 (다른 계정이 이미 저장해 간 기록이면 아니에요) */
export function ownsLocalStamps(storage: StorageLike | null, tag: string): boolean {
  try {
    const owner = storage?.getItem(STAMP_OWNER_KEY) ?? null;
    return owner === null || owner === tag;
  } catch {
    return false;
  }
}

/** 화면에 셀 날짜들. 계정 저장을 켰으면 서버 기록에, 내 것일 때만 이 기기 기록을 더해요. */
export function visibleStampDays(saved: boolean, server: string[], local: string[], owned: boolean): string[] {
  if (!saved) return local;
  return [...new Set([...server, ...(owned ? local : [])])].sort();
}

export const STAMP_PROMPT_KEY = "wanna500:stamp-prompt:v1";
export const STAMP_PROMPT_MIN_DAYS = 2;
export const STAMP_PROMPT_QUIET_DAYS = 14;

/**
 * 도장 저장을 권하는 카드를 보여줄지. 계정에 아직 저장하지 않았고(onSave 가 있을 때), 이 기기에 모아 둔 도장이 2일 이상이고,
 * '나중에'를 누른 지 14일이 지났을 때만. 권유는 저장 결정을 강요하지 않게 한 번 넘기면 한동안 조용히 있어요.
 */
export function shouldOfferStampSave(localCount: number, dismissedDay: string | null, today: string): boolean {
  if (localCount < STAMP_PROMPT_MIN_DAYS) return false;
  if (!dismissedDay || !VALID.test(dismissedDay)) return true;
  const gap = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dismissedDay}T00:00:00Z`)) / 86_400_000;
  return !(gap >= 0 && gap < STAMP_PROMPT_QUIET_DAYS);
}

/** 홈 상단 한 줄. 보너스 뽑기와 같은 기준(하루도 안 빠진 연속)으로 세요. */
export function stampLine(days: string[], today: string): string {
  const run = currentRun(days, today);
  if (run.stampedToday) return `도장 ${run.length}일째 ✓`;
  return run.length > 0 ? `도장 ${run.length}일째 · 오늘 뽑으면 ${run.length + 1}일째` : "오늘 뽑으면 도장 1일째";
}
