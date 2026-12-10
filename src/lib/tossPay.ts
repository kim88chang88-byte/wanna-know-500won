import { createHash, randomUUID } from "node:crypto";
import { DEMO_COINS, parseDemoProduct, type DemoProduct as BetaProduct } from "@/lib/demoBuy";

/** 토스 결제 상품. 베타 체험 상품에 더해 "조약돌 1개(500원)" 맛보기 상품이 있어요. */
export type DemoProduct = BetaProduct | "pack1";
export function parseTossProduct(v: unknown): DemoProduct | null {
  return v === "pack1" ? "pack1" : parseDemoProduct(v);
}

/*
 * 토스페이먼츠 결제 연동(테스트 단계)에서 쓰는 순수 함수 모음이에요.
 * - 가격은 항상 서버가 정해요. 화면에서 온 금액은 믿지 않고 토스가 돌려준 승인 결과와 맞춰 봐요.
 * - 승인된 결제는 주문 번호(orderId) 하나당 조약돌을 한 번만 지급해요. (coin_log 의 (user, kind, ref) 중복 방지)
 * - TOSS_PAYMENTS_ENABLED=true 이고 키가 둘 다 있을 때만 켜져요. 기본은 꺼짐이라 화면은 그대로예요.
 */
export const TOSS_KIND = "toss_pay";
export const TOSS_API = "https://api.tosspayments.com/v1/payments";
/** coin_grant DB 함수가 한 번에 받는 최대 개수 */
const MAX_GRANT = 10;

/** 상품별 판매 가격(원). PurchaseModal 의 가격표와 같아야 해요. */
export const PAY_PRICES: Record<DemoProduct, number> = { pack1: 500, pack2: 1000, pack7: 3000, pack22: 9000 };
export const PAY_NAMES: Record<DemoProduct, string> = {
  pack1: "조약돌 1개",
  pack2: "조약돌 2개",
  pack7: "진주 1개 + 보너스 조약돌 1개",
  pack22: "진주 3개 + 보너스 조약돌 4개",
};

export interface TossConfig {
  clientKey: string;
  secretKey: string;
}

/** 켜져 있고 키가 모두 있을 때만 설정을 돌려줘요. 아니면 null(= 꺼짐). */
export function tossConfig(env: Record<string, string | undefined> = process.env): TossConfig | null {
  if (env.TOSS_PAYMENTS_ENABLED !== "true") return null;
  const clientKey = env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim();
  const secretKey = env.TOSS_PAYMENTS_SECRET_KEY?.trim();
  if (!clientKey || !secretKey) return null;
  return { clientKey, secretKey };
}

/** 주문 번호. 토스 규칙(6~64자, 영문·숫자·-·_)에 맞고 상품 종류가 앞에 들어가요. */
export function newOrderId(product: DemoProduct, rand: string = randomUUID().replace(/-/g, "")): string {
  return `${product}_${rand}`;
}

const ORDER_RE = /^(pack1|pack2|pack7|pack22)_[0-9a-f]{32}$/;

/** 주문 번호에서 상품을 꺼내요. 형식이 다르면 null. */
export function productFromOrderId(orderId: unknown): DemoProduct | null {
  if (typeof orderId !== "string" || !ORDER_RE.test(orderId)) return null;
  return parseTossProduct(orderId.split("_")[0]);
}

/** 토스에 넘기는 회원 식별 값. 회원 번호를 그대로 쓰지 않고 해시해서 써요. */
export function customerKeyFor(sub: string, secret: string): string {
  return `c_${createHash("sha256").update(`${secret}:${sub}`).digest("hex").slice(0, 32)}`;
}

/** 조약돌 개수를 DB 가 한 번에 받는 크기로 나눠요. 예: 22 → [10, 10, 2] */
export function grantChunks(total: number): number[] {
  const out: number[] = [];
  for (let left = total; left > 0; left -= MAX_GRANT) out.push(Math.min(left, MAX_GRANT));
  return out;
}

/** 묶음 번호별 지급 기록 번호. 첫 묶음은 주문 번호 그대로, 나머지는 번호를 붙여요. */
export function grantRef(orderId: string, index: number): string {
  return index === 0 ? orderId : `${orderId}_${index}`;
}

export function coinsFor(product: DemoProduct): number {
  return product === "pack1" ? 1 : DEMO_COINS[product];
}

export interface TossPayment {
  status?: unknown;
  orderId?: unknown;
  totalAmount?: unknown;
  currency?: unknown;
  paymentKey?: unknown;
}

/** 토스가 돌려준 결제가 "이 주문, 이 금액, 승인 완료"인지 확인해요. */
export function paymentMatches(payment: TossPayment | null, orderId: string, product: DemoProduct): boolean {
  if (!payment) return false;
  return payment.status === "DONE" && payment.orderId === orderId && payment.totalAmount === PAY_PRICES[product] && (payment.currency === undefined || payment.currency === "KRW");
}

export type TossResult = { ok: true; payment: TossPayment } | { ok: false; code: string; message: string; status: number };

const basicAuth = (secretKey: string) => `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`;

async function parse(res: Response): Promise<TossResult> {
  const json = (await res.json().catch(() => null)) as (TossPayment & { code?: unknown; message?: unknown }) | null;
  if (res.ok && json) return { ok: true, payment: json };
  return { ok: false, code: typeof json?.code === "string" ? json.code : "UNKNOWN", message: typeof json?.message === "string" ? json.message : "결제 승인에 실패했어요.", status: res.status };
}

/** 결제 승인 요청. 같은 주문 번호로 다시 보내도 같은 결과가 오도록 Idempotency-Key 를 붙여요. */
export async function confirmPayment(fetchImpl: typeof fetch, secretKey: string, body: { paymentKey: string; orderId: string; amount: number }): Promise<TossResult> {
  const res = await fetchImpl(`${TOSS_API}/confirm`, {
    method: "POST",
    headers: { Authorization: basicAuth(secretKey), "Content-Type": "application/json", "Idempotency-Key": body.orderId },
    body: JSON.stringify(body),
  });
  return parse(res);
}

/** 이미 승인된 결제를 다시 조회해요. (지급 중 오류가 났을 때 안전하게 이어 가려고) */
export async function fetchPayment(fetchImpl: typeof fetch, secretKey: string, paymentKey: string): Promise<TossResult> {
  const res = await fetchImpl(`${TOSS_API}/${encodeURIComponent(paymentKey)}`, { method: "GET", headers: { Authorization: basicAuth(secretKey) } });
  return parse(res);
}

/**
 * 웹훅 본문에서 "전체 취소된 결제"만 골라 주문 번호와 결제 키를 꺼내요. 그 밖의 알림은 null.
 * 웹훅은 서명이 없어서 이 값을 그대로 믿지 않고, 꼭 토스에 다시 조회해서(verifyCanceled) 확인해요.
 */
export function canceledEventFrom(body: unknown): { orderId: string; paymentKey: string } | null {
  const b = body as { eventType?: unknown; data?: { status?: unknown; orderId?: unknown; paymentKey?: unknown } } | null;
  if (!b || b.eventType !== "PAYMENT_STATUS_CHANGED" || !b.data || b.data.status !== "CANCELED") return null;
  const { orderId, paymentKey } = b.data;
  if (productFromOrderId(orderId) === null || typeof orderId !== "string") return null;
  if (typeof paymentKey !== "string" || !/^[A-Za-z0-9_-]{1,200}$/.test(paymentKey)) return null;
  return { orderId, paymentKey };
}

/** 다시 조회한 결제가 "이 주문 · 전체 취소 완료"인지 확인해요. (일부 취소 PARTIAL_CANCELED 는 자동 회수하지 않아요) */
export function paymentCanceled(payment: TossPayment | null, orderId: string): boolean {
  return !!payment && payment.status === "CANCELED" && payment.orderId === orderId;
}
