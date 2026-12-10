import { describe, expect, it } from "vitest";
import { coinsFor, canceledEventFrom, paymentCanceled, confirmPayment, customerKeyFor, grantChunks, grantRef, newOrderId, PAY_PRICES, paymentMatches, productFromOrderId, tossConfig } from "../tossPay";

const OK_ENV = { TOSS_PAYMENTS_ENABLED: "true", NEXT_PUBLIC_TOSS_CLIENT_KEY: "test_ck_x", TOSS_PAYMENTS_SECRET_KEY: "test_sk_x" };

describe("토스페이먼츠 설정", () => {
  it("켜짐 값과 키가 모두 있을 때만 켜져요", () => {
    expect(tossConfig({})).toBeNull();
    expect(tossConfig({ ...OK_ENV, TOSS_PAYMENTS_ENABLED: "false" })).toBeNull();
    expect(tossConfig({ ...OK_ENV, TOSS_PAYMENTS_SECRET_KEY: "" })).toBeNull();
    expect(tossConfig({ ...OK_ENV, NEXT_PUBLIC_TOSS_CLIENT_KEY: undefined })).toBeNull();
    expect(tossConfig(OK_ENV)).toEqual({ clientKey: "test_ck_x", secretKey: "test_sk_x" });
  });
});

describe("주문 번호", () => {
  it("상품을 담고 있고 다시 꺼낼 수 있어요", () => {
    for (const p of ["pack1", "pack2", "pack7", "pack22"] as const) {
      const id = newOrderId(p);
      expect(id).toMatch(/^[A-Za-z0-9_-]{6,64}$/);
      expect(productFromOrderId(id)).toBe(p);
    }
  });
  it("형식이 다르면 거절해요", () => {
    expect(productFromOrderId("pack2_zzzz")).toBeNull();
    expect(productFromOrderId("pack99_" + "a".repeat(32))).toBeNull();
    expect(productFromOrderId(undefined)).toBeNull();
  });
  it("지급 기록 번호는 묶음마다 달라요", () => {
    expect(grantRef("o", 0)).toBe("o");
    expect(grantRef("o", 2)).toBe("o_2");
    expect(grantChunks(22)).toEqual([10, 10, 2]);
    expect(grantChunks(2)).toEqual([2]);
  });
  it("회원 식별 값은 회원 번호를 드러내지 않아요", () => {
    const k = customerKeyFor("12345", "s".repeat(32));
    expect(k).toMatch(/^c_[0-9a-f]{32}$/);
    expect(k).not.toContain("12345");
  });
});

describe("승인 결과 확인", () => {
  const id = newOrderId("pack7");
  it("승인 완료 · 같은 주문 · 같은 금액이어야 해요", () => {
    expect(paymentMatches({ status: "DONE", orderId: id, totalAmount: PAY_PRICES.pack7, currency: "KRW" }, id, "pack7")).toBe(true);
    expect(paymentMatches({ status: "DONE", orderId: id, totalAmount: 1000 }, id, "pack7")).toBe(false);
    expect(paymentMatches({ status: "CANCELED", orderId: id, totalAmount: 3000 }, id, "pack7")).toBe(false);
    expect(paymentMatches({ status: "DONE", orderId: "other", totalAmount: 3000 }, id, "pack7")).toBe(false);
    expect(paymentMatches(null, id, "pack7")).toBe(false);
  });
  it("승인 요청은 시크릿 키를 Basic 으로 보내고 주문 번호를 멱등 키로 써요", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const f = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ status: "DONE", orderId: id, totalAmount: 3000 }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await confirmPayment(f, "test_sk_x", { paymentKey: "pk", orderId: id, amount: 3000 });
    expect(r.ok).toBe(true);
    const h = (seen!.init.headers as Record<string, string>);
    expect(h.Authorization).toBe(`Basic ${Buffer.from("test_sk_x:").toString("base64")}`);
    expect(h["Idempotency-Key"]).toBe(id);
    expect(seen!.url).toBe("https://api.tosspayments.com/v1/payments/confirm");
  });
  it("오류 응답은 코드와 메시지를 돌려줘요", async () => {
    const f = (async () => new Response(JSON.stringify({ code: "ALREADY_PROCESSED_PAYMENT", message: "이미 처리됨" }), { status: 400 })) as unknown as typeof fetch;
    const r = await confirmPayment(f, "k", { paymentKey: "pk", orderId: id, amount: 3000 });
    expect(r).toEqual({ ok: false, code: "ALREADY_PROCESSED_PAYMENT", message: "이미 처리됨", status: 400 });
  });
});

describe("웹훅: 결제 취소 알림", () => {
  const orderId = `pack2_${"a".repeat(32)}`;
  const ev = (over: Record<string, unknown> = {}) => ({ eventType: "PAYMENT_STATUS_CHANGED", data: { status: "CANCELED", orderId, paymentKey: "pk_123", ...over } });
  it("전체 취소 알림만 골라요", () => {
    expect(canceledEventFrom(ev())).toEqual({ orderId, paymentKey: "pk_123" });
    expect(canceledEventFrom(ev({ status: "PARTIAL_CANCELED" }))).toBeNull();
    expect(canceledEventFrom(ev({ status: "DONE" }))).toBeNull();
    expect(canceledEventFrom({ eventType: "DEPOSIT_CALLBACK", data: ev().data })).toBeNull();
  });
  it("우리 주문 번호 형식이 아니거나 결제 키가 이상하면 무시해요", () => {
    expect(canceledEventFrom(ev({ orderId: "other_1" }))).toBeNull();
    expect(canceledEventFrom(ev({ paymentKey: "bad key!" }))).toBeNull();
    expect(canceledEventFrom(null)).toBeNull();
    expect(canceledEventFrom("x")).toBeNull();
  });
  it("다시 조회한 결제가 이 주문의 전체 취소일 때만 회수해요", () => {
    expect(paymentCanceled({ status: "CANCELED", orderId }, orderId)).toBe(true);
    expect(paymentCanceled({ status: "DONE", orderId }, orderId)).toBe(false);
    expect(paymentCanceled({ status: "CANCELED", orderId: "x" }, orderId)).toBe(false);
    expect(paymentCanceled(null, orderId)).toBe(false);
  });
});

describe("조약돌 1개(500원) 상품", () => {
  it("가격 500원, 조약돌 1개로 지급돼요", () => {
    expect(PAY_PRICES.pack1).toBe(500);
    expect(coinsFor("pack1")).toBe(1);
    const id = newOrderId("pack1");
    expect(productFromOrderId(id)).toBe("pack1");
    expect(paymentMatches({ status: "DONE", orderId: id, totalAmount: 500, currency: "KRW" }, id, "pack1")).toBe(true);
    expect(paymentMatches({ status: "DONE", orderId: id, totalAmount: 1000 }, id, "pack1")).toBe(false);
  });
});
