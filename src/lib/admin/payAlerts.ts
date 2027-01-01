/** 결제는 기록됐는데 조약돌 지급 기록이 없는 주문을 찾아요. (승인 뒤 지급 오류·화면 이탈로 생길 수 있어요) */
export interface PaymentRow {
  order_id: string;
  paid_at: string;
  canceled_at: string | null;
}

/** 방금 결제해서 지급이 진행 중일 수 있는 시간. 이 안의 주문은 아직 누락으로 보지 않아요. */
export const GRACE_MS = 10 * 60 * 1000;

export function ungrantedOrders(rows: PaymentRow[], grantedRefs: Set<string>, now: Date = new Date()): string[] {
  return rows
    .filter((r) => !r.canceled_at && !grantedRefs.has(r.order_id) && now.getTime() - new Date(r.paid_at).getTime() > GRACE_MS)
    .map((r) => r.order_id);
}

export function ungrantedAlert(orderIds: string[]): { level: "bad"; title: string; note: string } | null {
  if (orderIds.length === 0) return null;
  return {
    level: "bad",
    title: `결제는 됐는데 조약돌이 안 들어간 주문이 ${orderIds.length}건 있어`,
    note: `고객이 결제 확인 화면을 새로고침하면 복구돼요. 오래됐다면 직접 지급하거나 환불해 주세요. 주문: ${orderIds.slice(0, 5).join(", ")}`,
  };
}
