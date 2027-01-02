/** 자세 움직임(프레임 애니메이션) 끄기. 이 기기에만 저장해요. 기기가 "동작 줄이기"를 켜 두었으면 기본으로 꺼요. */
export const MOTION_OFF_KEY = "doyu-pose-motion-off";

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void };

/** 저장된 선택(없으면 null) */
export function readMotionOff(st: Store | null): boolean | null {
  try {
    const v = st?.getItem(MOTION_OFF_KEY);
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
}

export function writeMotionOff(st: Store | null, off: boolean): void {
  try {
    st?.setItem(MOTION_OFF_KEY, off ? "1" : "0");
  } catch {
    /* 저장하지 못해도 이번만 적용돼요 */
  }
}

/** 움직일지 여부: 직접 고른 선택이 먼저이고, 없으면 기기의 동작 줄이기 설정을 따라요 */
export const motionAllowed = (saved: boolean | null, reducedMotion: boolean): boolean => (saved === null ? !reducedMotion : !saved);
