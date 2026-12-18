/**
 * 토스 결제창으로 나갔다 오면 페이지를 새로 읽어서, 홈 화면 안에서 고른 메뉴(예: 둘의 궁합)가 사라져요.
 * 그래서 충전을 시작할 때 "어떤 메뉴에서 왔는지"만 이 탭(sessionStorage)에 잠깐 적어 두고,
 * 결제 뒤 홈이 열리면 한 번만 꺼내서 그 메뉴로 이어 줘요.
 * - 이름·생일 같은 입력값은 적지 않아요. (메뉴 이름·가격·프리미엄 여부와 계정 표식만)
 * - 계정 표식(tag)이 다르거나, 30분이 지났거나, 모양이 이상하면 버리고 지금처럼 첫 화면으로 둬요.
 */
export const PAY_RESUME_KEY = "wanna500:payResume:v1";
export const PAY_RESUME_TTL_MS = 30 * 60 * 1000;

export interface PayResume {
  fortune: string;
  price: string;
  premium: boolean;
}

type Store = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void };

function short(v: unknown, max: number): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= max;
}

export function savePayResume(store: Store | null, r: PayResume, tag: string | null | undefined, now: number = Date.now()): void {
  try {
    store?.setItem(PAY_RESUME_KEY, JSON.stringify({ ...r, tag: tag ?? "", at: now }));
  } catch {
    /* 저장이 막혀 있으면 첫 화면으로 돌아가요 */
  }
}

export function clearPayResume(store: Store | null): void {
  try {
    if (!store) return;
    if (store.removeItem) store.removeItem(PAY_RESUME_KEY);
    else store.setItem(PAY_RESUME_KEY, "");
  } catch {
    /* 무시 */
  }
}

/** 한 번만 꺼내요. 꺼내는 순간 지워요. 계정 표식이 다르면 null. */
export function takePayResume(store: Store | null, tag: string | null | undefined, now: number = Date.now()): PayResume | null {
  if (!store) return null;
  let raw: string | null = null;
  try {
    raw = store.getItem(PAY_RESUME_KEY);
  } catch {
    return null;
  }
  clearPayResume(store);
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<PayResume> & { at?: unknown; tag?: unknown };
    if (typeof d.at !== "number" || now - d.at > PAY_RESUME_TTL_MS || now < d.at - 60_000) return null;
    if (typeof d.tag !== "string" || d.tag !== (tag ?? "")) return null;
    if (!short(d.fortune, 40) || !short(d.price, 20)) return null;
    return { fortune: d.fortune, price: d.price, premium: d.premium === true };
  } catch {
    return null;
  }
}
