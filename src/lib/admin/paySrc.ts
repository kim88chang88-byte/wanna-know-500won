/** 관리자 "경로별 결제" 집계. 결제 기록 + 경로 이름표(없으면 null)를 경로별로 묶어요. */
export interface PayRow { order_id: string; amount: number; canceled_at: string | null; src: string | null }
export interface PaySrcStat { src: string; orders: number; amount: number; canceled: number }

/** 경로를 알 수 없는 결제를 묶는 이름 */
export const UNKNOWN_SRC = "(경로 모름)";

export function payBySrc(rows: PayRow[]): PaySrcStat[] {
  const m = new Map<string, PaySrcStat>();
  for (const r of rows) {
    const key = r.src ?? UNKNOWN_SRC;
    const cur = m.get(key) ?? { src: key, orders: 0, amount: 0, canceled: 0 };
    if (r.canceled_at) cur.canceled += 1;
    else {
      cur.orders += 1;
      cur.amount += Number.isFinite(r.amount) ? r.amount : 0;
    }
    m.set(key, cur);
  }
  return [...m.values()].sort((a, b) => b.amount - a.amount || b.orders - a.orders);
}
