import { pillarsOf } from "@/lib/premium/report";
import { resolvePersonName, shortName } from "@/lib/personName";
import type { SavedPerson } from "@/lib/people";
import type { SavedProfile } from "@/lib/profile";
import { summarizeReport, type ChatCtx } from "@/lib/chatContext";
import type { VaultSnapshot } from "@/lib/vault";
import { monthChatSummary, situationChatSummary } from "@/lib/daily/chatSummary";
import { monthChartOf } from "@/lib/daily/monthly";
import { isMonthPick } from "@/lib/daily/monthPick";

/*
 * 보관함의 지난 풀이를 상담실로 이어 가기. 보관함에는 생년월일을 담지 않아서, 풀이에 남은 네 기둥이
 * 저장된 내 정보(또는 기억해 둔 사람)의 네 기둥과 같을 때만 그 사람 사주로 이어 가요.
 * 누구 풀이인지 알 수 없거나 궁합이면 null (다른 사람 사주로 잘못 답하지 않게요).
 */
export interface VaultOwner {
  birth: SavedProfile;
  name: string | null;
  other: boolean;
}

const KEYS = ["year", "month", "day", "hour"] as const;

function pillarMap(raw: unknown): Record<string, string | null> | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const out: Record<string, string | null> = {};
  for (const p of raw as Array<{ key?: unknown; full?: unknown } | null>) {
    if (typeof p?.key !== "string") return null;
    out[p.key] = typeof p.full === "string" ? p.full : null;
  }
  return KEYS.every((k) => k in out) && out.year && out.month && out.day ? out : null;
}

function matches(saved: Record<string, string | null>, birth: SavedProfile): boolean {
  try {
    const mine = pillarMap(pillarsOf(birth));
    return mine !== null && KEYS.every((k) => mine[k] === saved[k]);
  } catch {
    return false;
  }
}

export function vaultOwner(pillars: unknown, profile: SavedProfile | null, people: SavedPerson[]): VaultOwner | null {
  const saved = pillarMap(pillars);
  if (!saved) return null;
  if (profile && matches(saved, profile)) return { birth: profile, name: null, other: false };
  const p = people.find((x) => matches(saved, x.birth));
  return p ? { birth: p.birth, name: shortName(resolvePersonName(p.label, p.relation)) ?? p.label, other: true } : null;
}

/** 월 운세·상황 뽑기로 저장한 풀이면 그 결과를 요약으로 써요(상담가도 그 주제를 따라가요). */
function dailySummary(s: VaultSnapshot): string | null {
  const chart = s.month || s.situation ? monthChartOf(s.report.pillars) : null;
  if (!chart) return null;
  if (s.month) return monthChatSummary(chart, s.month, isMonthPick(s.monthPick) ? s.monthPick : null);
  return s.situation ? situationChatSummary(chart, s.situation.key, s.situation.day) : null;
}

export function vaultChatCtx(s: VaultSnapshot, profile: SavedProfile | null, people: SavedPerson[]): ChatCtx | null {
  if (s.report.compat) return null;
  const o = vaultOwner(s.report.pillars, profile, people);
  if (!o) return null;
  return {
    kind: "reading",
    summary: dailySummary(s) ?? summarizeReport(s.report),
    birth: o.birth,
    ...(o.name ? { name: o.name } : {}),
    ...(o.other ? { other: true } : {}),
    ...(s.topic === "study" ? { topic: "study" as const } : {}),
    ...(s.premium ? { premium: true } : {}),
  };
}
