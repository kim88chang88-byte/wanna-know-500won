import { kstDay } from "@/lib/db/kst";

/** 미리보기 랜딩에서 결제까지의 날짜별 흐름. 랜딩 단계는 '그날 랜딩에 도착한 사람' 안에서만 세요. */
export const LANDING_STEPS = [
  { key: "lp_view", label: "도착" },
  { key: "lp_done", label: "생일" },
  { key: "lp_taste", label: "맛보기" },
  { key: "lp_taste_login", label: "이어감" },
  { key: "login_done", label: "로그인" },
  { key: "pay_open", label: "결제창" },
] as const;

export const LANDING_EVENTS = LANDING_STEPS.map((s) => s.key);

export interface LandingRow {
  day: string;
  /** LANDING_STEPS 순서대로의 사람 수 */
  steps: number[];
  /** 그날 결제가 완료된 건수(랜딩과 상관없이 전체, 취소 제외) */
  paid: number;
}

export interface LandingFlow {
  rows: LandingRow[];
  total: { steps: number[]; paid: number };
}

export function buildLandingFlow(
  events: Array<{ day: string; vid: string; event: string }>,
  payments: Array<{ paid_at: string; canceled_at: string | null }>,
  sinceDay: string,
): LandingFlow {
  const byDay = new Map<string, Map<string, Set<string>>>(); // 날짜 → 방문자 → 그날 한 행동
  for (const e of events) {
    if (e.day < sinceDay) continue;
    const people = byDay.get(e.day) ?? new Map<string, Set<string>>();
    byDay.set(e.day, people.set(e.vid, (people.get(e.vid) ?? new Set<string>()).add(e.event)));
  }
  const paidBy = new Map<string, number>();
  for (const p of payments) {
    if (p.canceled_at) continue;
    const day = kstDay(new Date(p.paid_at));
    if (day >= sinceDay) paidBy.set(day, (paidBy.get(day) ?? 0) + 1);
  }
  const rows: LandingRow[] = [];
  for (const day of new Set([...byDay.keys(), ...paidBy.keys()])) {
    const arrived = [...(byDay.get(day)?.values() ?? [])].filter((s) => s.has("lp_view"));
    const steps = LANDING_STEPS.map((step) => arrived.filter((s) => s.has(step.key)).length);
    const paid = paidBy.get(day) ?? 0;
    if (arrived.length > 0 || paid > 0) rows.push({ day, steps, paid });
  }
  rows.sort((a, b) => b.day.localeCompare(a.day));
  const total = {
    steps: LANDING_STEPS.map((_, i) => rows.reduce((a, r) => a + r.steps[i], 0)),
    paid: rows.reduce((a, r) => a + r.paid, 0),
  };
  return { rows, total };
}
