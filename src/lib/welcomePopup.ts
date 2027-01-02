/*
 * 로그인한 사람이 홈에 들어오면 한 번 보여 주는 환영 팝업의 노출 규칙이에요. (날짜는 모두 한국 시간)
 * - 로그아웃 상태에서는 절대 보여 주지 않아요.
 * - 하루에 한 번만: 보여 준 날을 WELCOME_SHOWN_KEY 에 적어요. 닫기만 눌러도 그날은 다시 안 떠요.
 * - "오늘 하루 보지 않기"를 체크하고 닫으면 그 날짜를 WELCOME_HIDE_KEY 에 적어요. (다음 날 0시부터 다시 보여 줘요)
 * - 다른 창(모달·안내)이 떠 있는 동안은 띄우지 않아요. welcomeBlocked 로 판단해요.
 */
export const WELCOME_SHOWN_KEY = "doyu-welcome-shown";
export const WELCOME_HIDE_KEY = "doyu-welcome-hide";
/** 이 팝업에서 누른 버튼을 재는 이벤트(visitTrack) */
export const WELCOME_EVENTS = { view: "welcome_view", go: "lp_welcome_popup", close: "welcome_close" } as const;
/** 오늘의 운세로 가는 자판기(홈이 ?pick= 으로 여는 것과 같은 키) */
export const WELCOME_GO_MACHINE = "machine-success";

export const WELCOME_TITLE = "도유사주에 오신 걸 환영해요";
export const WELCOME_BODY = "다섯 친구가 새해 인사를 전해요. 오늘의 운세부터 가볍게 확인해 보세요.";

/** 한국 시간 날짜(YYYY-MM-DD) */
export function seoulDay(now: number = Date.now()): string {
  return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

export interface WelcomeState {
  loggedIn: boolean;
  today: string;
  shownDay: string | null;
  hideDay: string | null;
}

export function shouldShowWelcome(s: WelcomeState): boolean {
  if (!s.loggedIn) return false;
  if (s.shownDay === s.today) return false;
  if (s.hideDay === s.today) return false;
  return true;
}

interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export function readWelcomeState(st: Store | null, loggedIn: boolean, now: number = Date.now()): WelcomeState {
  let shownDay: string | null = null;
  let hideDay: string | null = null;
  try {
    shownDay = st?.getItem(WELCOME_SHOWN_KEY) ?? null;
    hideDay = st?.getItem(WELCOME_HIDE_KEY) ?? null;
  } catch {
    /* 저장소를 못 읽으면 처음인 것으로 봐요 */
  }
  return { loggedIn, today: seoulDay(now), shownDay, hideDay };
}

/** 보여 준 날 기록(하루 한 번) */
export function markWelcomeShown(st: Store | null, now: number = Date.now()): void {
  try {
    st?.setItem(WELCOME_SHOWN_KEY, seoulDay(now));
  } catch {
    /* 저장 실패는 무시 */
  }
}

/** "오늘 하루 보지 않기"를 체크하고 닫았을 때 */
export function markWelcomeHidden(st: Store | null, now: number = Date.now()): void {
  try {
    st?.setItem(WELCOME_HIDE_KEY, seoulDay(now));
  } catch {
    /* 저장 실패는 무시 */
  }
}

/** 다른 창이 떠 있거나 모달 상태가 켜져 있으면 띄우지 않아요 */
export function welcomeBlocked(modalOpen: boolean, hasDialogInDom: boolean): boolean {
  return modalOpen || hasDialogInDom;
}
