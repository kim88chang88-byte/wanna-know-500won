/*
 * 정식 오픈 안내 팝업(새해 인사 + 체험 기간·재화 초기화 안내): 첫 화면에서 보여 줘요.
 * 닫기만 눌러도 이 기기에서는 다시 뜨지 않아요. 안내 내용을 바꾸면 OPEN_NOTICE_VERSION 을 올려서 다시 보여 줘요.
 * 정식 오픈 날짜가 정해지면 OPEN_NOTICE_UNTIL(KST, 포함)에 마지막 날을 적어 주세요. 비워 두면 계속 보여 줘요.
 */
export const OPEN_NOTICE_KEY = "wanna500_open_notice_seen";
import { payLive } from "@/lib/payMode";

/** 체험 모드와 정식 오픈 모드의 버전이 달라, 정식 오픈 후에는 닫았던 사람에게도 한 번 다시 보여 줘요. */
export const OPEN_NOTICE_VERSION = payLive() ? "2026-12-19-grand-open" : "2026-12-14-trial";
/** 정식 오픈 안내는 오픈한 날(KST)까지만 새 방문자에게 보여 줘요. */
export const OPEN_NOTICE_UNTIL: string | null = payLive() ? "2026-12-19" : null;
export const OPEN_NOTICE_DATE_LABEL = "2026년 12월 19일";

export function shouldShowOpenNotice(stored: string | null, today: string): boolean {
  if (OPEN_NOTICE_UNTIL && today > OPEN_NOTICE_UNTIL) return false;
  return stored !== OPEN_NOTICE_VERSION;
}
