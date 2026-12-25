/*
 * 가격 안내 문구 모음. 조약돌 개수를 앞에, 원 단위는 뒤 괄호에 보조로 써요.
 * 값(금액·조약돌 수)을 바꾸는 파일이 아니라 "어떻게 말하는지"만 모아 둔 곳이에요.
 */

/** 프리미엄을 열 때 쓰는 두 가지 방법의 관계 (결제창 등 한 문장이 필요한 곳) */
export const PREMIUM_PACK_SENTENCE =
  "프리미엄 종합 사주는 조약돌 19개 (9,500원)이고, 조약돌 22개 (9,000원) 패키지로 열면 500원 덜 내고 조약돌 3개가 남아요.";

/** 좁은 카드용 짧은 안내 */
export const PREMIUM_PACK_SHORT = "충전 패키지(22개·9,000원)로 열면 500원 아끼고 조약돌 3개가 남아요";

/** "조약돌 2개 (1,000원)" 처럼 조약돌을 앞에 둔 표기 */
export function pebbleFirst(pebbles: number): string {
  return `조약돌 ${pebbles}개 (${(pebbles * 500).toLocaleString("ko-KR")}원)`;
}
