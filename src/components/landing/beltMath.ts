/** 운세 카드 3D 벨트의 계산만 모아 둔 곳이에요 (화면 코드와 분리해서 테스트하기 쉽게). */

export const BELT_COUNT = 6;
const RADIUS = 270;
const STEP_DEG = 38;

/** pos(소수 가능)에서 i번째 카드가 가운데에서 얼마나 떨어져 있는지 (-3 이상 3 미만) */
export function beltOffset(i: number, pos: number, n: number = BELT_COUNT): number {
  const half = n / 2;
  return ((((i - pos + half) % n) + n) % n) - half;
}

/** 지금 가운데에 가장 가까운 카드 번호 */
export function beltCenterIndex(pos: number, n: number = BELT_COUNT): number {
  return ((Math.round(pos) % n) + n) % n;
}

/** i번째 카드로 가는 가장 가까운 방향의 목표 위치 */
export function beltTargetPos(i: number, pos: number, n: number = BELT_COUNT): number {
  let d = (((i - pos) % n) + n) % n;
  if (d > n / 2) d -= n;
  return Math.round(pos + d);
}

export interface BeltCardStyle {
  transform: string;
  filter: string;
  opacity: number;
  zIndex: number;
  /** 0 이면 흑백·어두움, 1 이면 가운데 (컬러·반짝임) */
  focus: number;
}

/** d: 가운데에서 떨어진 정도 (beltOffset 결과) */
export function beltCardStyle(d: number): BeltCardStyle {
  const ad = Math.abs(d);
  const ang = d * STEP_DEG;
  const rad = (ang * Math.PI) / 180;
  const x = RADIUS * Math.sin(rad);
  const z = RADIUS * (Math.cos(rad) - 1);
  // 가운데 카드는 1.2배, 바로 옆은 1배, 더 먼 카드는 조금씩 작아져요
  const scale = 1.2 - 0.2 * Math.min(ad, 1) - 0.1 * Math.max(0, Math.min(ad, 2) - 1);
  const gray = Math.min(1, ad * 1.6);
  const bright = 1 - 0.55 * Math.min(1, ad);
  return {
    transform: `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(ang * 0.6).toFixed(1)}deg) scale(${scale.toFixed(3)})`,
    filter: `grayscale(${gray.toFixed(2)}) brightness(${bright.toFixed(2)})`,
    opacity: ad <= 2 ? 1 : Math.max(0, 3 - ad),
    zIndex: Math.round(100 - ad * 10),
    focus: Math.max(0, 1 - ad * 2.5),
  };
}
