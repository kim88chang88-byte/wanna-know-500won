/*
 * 브라우저에서 토스페이먼츠 결제창을 여는 공통 코드예요. (테스트 결제 화면과 도리 메뉴판이 함께 써요)
 * 금액은 서버(/api/pay/toss/order)가 정해서 돌려준 값만 써요.
 */
import { clearPayResume, savePayResume, type PayResume } from "@/lib/payResume";

export type TossProductId = "pack1" | "pack2" | "pack7" | "pack22";

interface TossPaymentInstance {
  requestPayment(args: Record<string, unknown>): Promise<void>;
}
type TossFactory = (clientKey: string) => { payment(args: { customerKey: string }): TossPaymentInstance };

const SDK_URL = "https://js.tosspayments.com/v2/standard";

function loadSdk(): Promise<TossFactory> {
  const w = window as unknown as { TossPayments?: TossFactory };
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.onload = () => (w.TossPayments ? resolve(w.TossPayments) : reject(new Error("sdk")));
    s.onerror = () => reject(new Error("sdk"));
    document.head.appendChild(s);
  });
}

const RETURN_KEY = "wanna500:payReturn";

/** 돌아올 주소로 써도 안전한지: 같은 사이트 안의 주소만, 결제 화면 자신은 빼요. */
export function safeReturnPath(p: unknown): string {
  if (typeof p !== "string" || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/pay/") || p.length > 300) return "/";
  return p;
}

function rememberReturn() {
  try {
    sessionStorage.setItem(RETURN_KEY, safeReturnPath(location.pathname + location.search));
  } catch {
    /* 저장이 막혀 있으면 그냥 첫 화면으로 돌아가요 */
  }
}

/** 결제 전에 있던 화면 주소를 돌려줘요. (없거나 이상하면 첫 화면) */
export function readReturnPath(): string {
  try {
    return safeReturnPath(sessionStorage.getItem(RETURN_KEY));
  } catch {
    return "/";
  }
}

/** 결제창을 열어요. 실패하면 사용자에게 보여줄 문장이 든 Error(+code)를 던져요. */
export async function startTossPayment(product: TossProductId, resume?: { target: PayResume; tag?: string | null }): Promise<void> {
  rememberReturn();
  // 홈 안에서 고른 메뉴(궁합 등)는 주소에 없어서, 돌아와서 이어 주려고 메뉴 이름만 이 탭에 적어 둬요.
  const store = typeof sessionStorage === "undefined" ? null : sessionStorage;
  if (resume) savePayResume(store, resume.target, resume.tag);
  else clearPayResume(store);
  try {
    await openToss(product);
  } catch (e) {
    // 결제창이 안 열렸거나 취소했으면 이어 갈 메뉴 기록도 지워요 (나중에 엉뚱하게 열리지 않게)
    clearPayResume(store);
    throw e;
  }
}

async function openToss(product: TossProductId): Promise<void> {
  const res = await fetch("/api/pay/toss/order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product }) });
  if (res.status === 401) throw new Error("로그인 후 이용해 주세요.");
  if (!res.ok) throw new Error("결제를 시작하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
  const o = (await res.json()) as { clientKey: string; customerKey: string; orderId: string; orderName: string; amount: number };
  const TossPayments = await loadSdk();
  const payment = TossPayments(o.clientKey).payment({ customerKey: o.customerKey });
  await payment.requestPayment({
    method: "CARD",
    amount: { currency: "KRW", value: o.amount },
    orderId: o.orderId,
    orderName: o.orderName,
    successUrl: `${location.origin}/pay/toss/success`,
    failUrl: `${location.origin}/pay/toss/fail`,
  });
}

/** 결제창 오류를 사용자에게 보여줄 문장으로 바꿔요. */
export function tossErrorMessage(e: unknown): string {
  const err = e as { code?: string; message?: string };
  if (err?.code === "USER_CANCEL") return "결제를 취소했어요.";
  return `${err?.message || "결제창을 열지 못했어요."}${err?.code ? ` (오류 코드: ${err.code})` : ""}`;
}
