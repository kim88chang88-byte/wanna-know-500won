import { describe, expect, it } from "vitest";
import { buildLandingFlow } from "../landingFlow";
import { TEST_PAY_ORDER_IDS, testOrderMatcher } from "../testPayments";

const e = (day: string, vid: string, event: string) => ({ day, vid, event });

describe("랜딩 흐름표", () => {
  it("그날 랜딩에 도착한 사람 안에서만 단계를 세요", () => {
    const flow = buildLandingFlow(
      [e("2026-12-29", "a", "lp_view"), e("2026-12-29", "a", "lp_done"), e("2026-12-29", "a", "login_done"), e("2026-12-29", "b", "lp_view"), e("2026-12-29", "c", "login_done")],
      [],
      "2026-12-01",
    );
    expect(flow.rows).toEqual([{ day: "2026-12-29", steps: [2, 1, 0, 0, 1, 0], paid: 0, paidAmount: 0 }]);
  });

  it("결제는 한국 날짜로 묶고 취소와 기간 밖은 빼요", () => {
    const flow = buildLandingFlow(
      [e("2026-12-28", "a", "lp_view")],
      [
        { paid_at: "2026-12-28T16:00:00Z", canceled_at: null },
        { paid_at: "2026-12-28T01:00:00Z", canceled_at: "2026-12-28T02:00:00Z" },
        { paid_at: "2026-11-01T01:00:00Z", canceled_at: null },
      ],
      "2026-12-01",
    );
    expect(flow.rows.map((r) => [r.day, r.paid])).toEqual([["2026-12-29", 1], ["2026-12-28", 0]]);
    expect(flow.total).toEqual({ steps: [1, 0, 0, 0, 0, 0], paid: 1, paidAmount: 0 });
  });
});

describe("결제 건수·금액과 테스트 결제 제외", () => {
  const pay = (order_id: string, paid_at: string, amount: number, canceled_at: string | null = null) => ({ order_id, paid_at, amount, canceled_at });
  // 실제 12월 테스트 7건과 1월 실결제 5건(+ 취소 1건)과 같은 모양
  const test7 = [
    pay(TEST_PAY_ORDER_IDS[0], "2026-12-18T12:26:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[1], "2026-12-18T13:54:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[2], "2026-12-19T04:24:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[3], "2026-12-19T04:28:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[4], "2026-12-19T04:31:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[5], "2026-12-23T14:07:00Z", 1000),
    pay(TEST_PAY_ORDER_IDS[6], "2026-12-23T14:15:00Z", 500),
  ];
  const real = [
    pay("r1", "2026-12-31T23:40:00Z", 9000),
    pay("r2", "2027-01-01T12:54:00Z", 500),
    pay("r3", "2027-01-01T13:26:00Z", 500),
    pay("r4", "2027-01-01T16:00:00Z", 1000),
    pay("r5", "2027-01-01T19:10:00Z", 1000),
  ];
  const canceled = pay("c1", "2026-12-18T14:09:00Z", 500, "2026-12-18T14:09:57Z");
  const match = testOrderMatcher({});

  it("테스트 7건을 빼면 실제 5건, 날짜별 금액 합이 합계와 같아요", () => {
    const flow = buildLandingFlow([], [...test7, canceled, ...real], "2026-12-01", match);
    expect(flow.rows.map((r) => [r.day, r.paid, r.paidAmount])).toEqual([["2027-01-02", 2, 2000], ["2027-01-01", 3, 10000]]);
    expect(flow.total.paid).toBe(5);
    expect(flow.total.paidAmount).toBe(12000);
    expect(flow.rows.reduce((a, r) => a + r.paidAmount, 0)).toBe(flow.total.paidAmount);
    expect(flow.excluded.test).toEqual({ count: 7, amount: 6500 });
    expect(flow.excluded.canceled).toEqual({ count: 1, amount: 500 });
  });
  it("날짜로 12월을 통째로 빼지 않아요: 테스트 목록에 없는 12월 결제는 남아요", () => {
    const flow = buildLandingFlow([], [pay("real-dec", "2026-12-20T03:00:00Z", 1000), ...test7], "2026-12-01", match);
    expect(flow.total.paid).toBe(1);
    expect(flow.rows[0].day).toBe("2026-12-20");
  });
  it("취소·환불은 건수와 금액 모두 합계에서 빠지고, 취소된 테스트 건은 한 번만 세요", () => {
    const flow = buildLandingFlow([], [...real, pay(TEST_PAY_ORDER_IDS[0], "2026-12-18T12:26:00Z", 1000, "2026-12-18T13:00:00Z"), pay("r6", "2027-01-01T10:00:00Z", 500, "2027-01-01T11:00:00Z")], "2026-12-01", match);
    expect(flow.total).toMatchObject({ paid: 5, paidAmount: 12000 });
    expect(flow.excluded.canceled).toEqual({ count: 2, amount: 1500 });
    expect(flow.excluded.test.count).toBe(0);
  });
  it("환경변수로 테스트 주문을 더할 수 있어요", () => {
    const m = testOrderMatcher({ PAY_TEST_ORDER_IDS: " x1 , x2 " });
    expect(m("x2") && m(TEST_PAY_ORDER_IDS[0]) && !m("r1") && !m(null)).toBe(true);
  });
});
