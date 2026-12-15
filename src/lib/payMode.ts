/*
 * 정식 결제 스위치. NEXT_PUBLIC_TOSS_PUBLIC=true 로 두고 다시 배포(Redeploy)하면
 * 모든 회원의 메뉴판 결제가 토스 결제창으로 이어지고, 체험 구매와 체험 안내 문구는 사라져요.
 * 꺼져 있으면(기본) 지금처럼 체험 구매예요. 토스 키가 실제 결제용(live_)일 때만 켜세요.
 */
export function payLive(env: Record<string, string | undefined> = process.env): boolean {
  return env.NEXT_PUBLIC_TOSS_PUBLIC === "true";
}
