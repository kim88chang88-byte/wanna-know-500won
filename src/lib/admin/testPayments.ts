/**
 * 관리자 집계에서 뺄 테스트 결제.
 * 12월 결제 7건(12/18 2건, 12/19 3건, 12/23 2건)은 운영 전 점검용 결제라 집계에서만 제외해요.
 * 날짜로 통째로 빼지 않고 주문번호로만 가려요. 기록은 지우거나 바꾸지 않아요(pay_records 그대로).
 * 앞으로 생기는 테스트 결제는 환경변수 PAY_TEST_ORDER_IDS(쉼표로 구분한 주문번호)로 더할 수 있어요.
 */
export const TEST_PAY_ORDER_IDS: readonly string[] = [
  "pack2_1a0e0a31ad1c4a2bae119e8ed98ddd78",
  "pack2_dc8c03c7f564494592c2be9421fa140a",
  "pack2_5cc2247d43a54907b9d9b63a023f1145",
  "pack2_07da2eb1b8f1454cadfbd178943d6a63",
  "pack2_68c18232a1594c71a90e4ba78febc69a",
  "pack2_0f398e4aeaf0439fab42354e2bec32e8",
  "pack1_dd139445521340ff82ec7134c5c2cedf",
];

export function testOrderMatcher(env: Record<string, string | undefined> = process.env): (orderId: string | null | undefined) => boolean {
  const extra = (env.PAY_TEST_ORDER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const ids = new Set([...TEST_PAY_ORDER_IDS, ...extra]);
  return (orderId) => !!orderId && ids.has(orderId);
}
