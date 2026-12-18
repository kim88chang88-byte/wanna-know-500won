/*
 * 정식 결제 스위치. NEXT_PUBLIC_TOSS_PUBLIC=true 로 두고 다시 배포(Redeploy)하면
 * 모든 회원의 메뉴판 결제가 토스 결제창으로 이어지고, 체험 구매와 체험 안내 문구는 사라져요.
 * 꺼져 있으면(기본) 지금처럼 체험 구매예요. 토스 키가 실제 결제용(live_)일 때만 켜세요.
 *
 * 주의: 클라이언트 번들에는 process.env.NEXT_PUBLIC_... 리터럴 접근만 인라인돼요.
 * process.env 객체를 통째로 넘겨 동적으로 읽으면 클라이언트에서는 항상 undefined라
 * 정식 오픈 뒤에도 체험 안내가 남습니다. 그래서 인자가 없을 때는 리터럴로 읽어요.
 */
export function payLive(env?: Record<string, string | undefined>): boolean {
  return (env ? env.NEXT_PUBLIC_TOSS_PUBLIC : process.env.NEXT_PUBLIC_TOSS_PUBLIC) === "true";
}

/**
 * 정식 스위치가 켜졌는데 클라이언트 키가 테스트 키(test_ck_)거나 없으면 true.
 * 이 조합으로 결제를 시작하면 실제 청구가 안 되거나 실패하므로, 화면·서버 모두 막아요.
 * 스위치가 꺼져 있으면(체험/심사) 기존 동작 그대로라 false예요. 키 값은 어디에도 출력하지 않아요.
 */
export function payKeyBlocked(env?: Record<string, string | undefined>): boolean {
  if (!payLive(env)) return false;
  const key = (env ? env.NEXT_PUBLIC_TOSS_CLIENT_KEY : process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY)?.trim();
  return !key || key.startsWith("test_");
}
