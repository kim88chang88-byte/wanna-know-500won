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
  /** 그날 결제가 완료된 건수(랜딩과 상관없이 그날 전체. 취소·환불과 테스트 결제는 뺌) */
  paid: number;
  /** 위 결제 건의 금액 합(원) */
  paidAmount: number;
}

export interface PaySide {
  count: number;
  amount: number;
}

export interface LandingFlow {
  rows: LandingRow[];
  total: { steps: number[]; paid: number; paidAmount: number };
  /** 합계에서 뺀 것: 취소·환불(전액 취소 기준), 테스트 결제. 같은 기간 안의 건수와 금액이에요. */
  excluded: { canceled: PaySide; test: PaySide };
}

export interface PaymentInput {
  paid_at: string;
  canceled_at: string | null;
  order_id?: string | null;
  amount?: number | null;
}

export function buildLandingFlow(
  events: Array<{ day: string; vid: string; event: string }>,
  payments: PaymentInput[],
  sinceDay: string,
  isTestOrder: (orderId: string | null | undefined) => boolean = () => false,
): LandingFlow {
  const byDay = new Map<string, Map<string, Set<string>>>(); // 날짜 → 방문자 → 그날 한 행동
  for (const e of events) {
    if (e.day < sinceDay) continue;
    const people = byDay.get(e.day) ?? new Map<string, Set<string>>();
    byDay.set(e.day, people.set(e.vid, (people.get(e.vid) ?? new Set<string>()).add(e.event)));
  }
  const paidBy = new Map<string, PaySide>();
  const excluded = { canceled: { count: 0, amount: 0 }, test: { count: 0, amount: 0 } };
  for (const p of payments) {
    const day = kstDay(new Date(p.paid_at));
    if (day < sinceDay) continue;
    const amount = Number.isFinite(p.amount) ? Number(p.amount) : 0;
    // 취소·환불이 먼저예요. 테스트이면서 취소된 건은 취소로만 세서 두 번 빼지 않아요.
    const bucket = p.canceled_at ? excluded.canceled : isTestOrder(p.order_id) ? excluded.test : null;
    if (bucket) {
      bucket.count += 1;
      bucket.amount += amount;
      continue;
    }
    const cur = paidBy.get(day) ?? { count: 0, amount: 0 };
    paidBy.set(day, { count: cur.count + 1, amount: cur.amount + amount });
  }
  const rows: LandingRow[] = [];
  for (const day of new Set([...byDay.keys(), ...paidBy.keys()])) {
    const arrived = [...(byDay.get(day)?.values() ?? [])].filter((s) => s.has("lp_view"));
    const steps = LANDING_STEPS.map((step) => arrived.filter((s) => s.has(step.key)).length);
    const pay = paidBy.get(day) ?? { count: 0, amount: 0 };
    if (arrived.length > 0 || pay.count > 0) rows.push({ day, steps, paid: pay.count, paidAmount: pay.amount });
  }
  rows.sort((a, b) => b.day.localeCompare(a.day));
  const total = {
    steps: LANDING_STEPS.map((_, i) => rows.reduce((a, r) => a + r.steps[i], 0)),
    paid: rows.reduce((a, r) => a + r.paid, 0),
    paidAmount: rows.reduce((a, r) => a + r.paidAmount, 0),
  };
  return { rows, total, excluded };
}
