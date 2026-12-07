/*
 * 정식 오픈 안내 팝업(새해 인사 + 오픈 베타 재화 초기화 안내): 첫 화면에서 보여 줘요.
 * "오늘 하루 보지 않기"를 체크하고 닫으면 그날(KST)은 다시 보여주지 않아요.
 * 정식 오픈 날짜가 정해지면 OPEN_NOTICE_UNTIL(KST, 포함)에 마지막 날을 적어 주세요. 비워 두면 계속 보여 줘요.
 */
export const OPEN_NOTICE_KEY = "wanna500_open_notice_hide";
export const OPEN_NOTICE_UNTIL: string | null = null;

export function shouldShowOpenNotice(stored: string | null, today: string): boolean {
  if (OPEN_NOTICE_UNTIL && today > OPEN_NOTICE_UNTIL) return false;
  return stored !== today;
}
