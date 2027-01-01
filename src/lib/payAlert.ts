/*
 * 운영자 알림. PAY_ALERT_WEBHOOK_URL(슬랙·디스코드 등 수신 웹훅 주소)이 있을 때만 보내요. 없으면 아무 일도 안 해요.
 * - 주문 번호·상품·금액 같은 운영 정보만 적고, 회원 번호·이름·연락처는 넣지 않아요.
 * - 알림이 실패해도 결제와 지급은 절대 막지 않아요. (3초 안에 끝나지 않으면 포기)
 */
export async function notifyOps(text: string, env: Record<string, string | undefined> = process.env, fetcher: typeof fetch = fetch): Promise<void> {
  const url = env.PAY_ALERT_WEBHOOK_URL?.trim();
  if (!url || !/^https:\/\//.test(url)) return;
  const msg = text.slice(0, 500);
  try {
    // 슬랙은 text, 디스코드는 content 를 읽어요. 둘 다 넣어요.
    await fetcher(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: msg, content: msg }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* 알림 실패는 무시해요 */
  }
}
