import { payLive } from "@/lib/payMode";

/*
 * 체험 결제 기간 안내: 사이트 전체에서 이 한 문장만 써요. (팝업·결제 화면·부족 안내창·FAQ·환불 안내·운세 모달)
 * 정식 결제가 열리면 TRIAL_PERIOD 를 false 로 바꾸면 이 안내가 모두 사라져요.
 */
export const TRIAL_PERIOD = !payLive();

/** 사이트 전체에서 쓰는 단일 정책 문장 */
export const TRIAL_NOTICE = "지금은 체험 기간이라 실제로 결제되지 않아요. 정식 오픈 때 조약돌·진주는 초기화돼요.";

/** 가격 옆에 작게 붙이는 말 */
export const TRIAL_PRICE_NOTE = "체험 기간, 실제 청구 없음";

/** 프리미엄 종합 사주 한 권 가격: 진주 3개(9,000원) + 조약돌 1개(500원) */
export const PREMIUM_PRICE_LABEL = "9,500원";

/** 프리미엄 가격 표기 한 줄: 화면마다 따로 쓰지 않고 이 문장을 그대로 써요. */
export const PREMIUM_PRICE_TEXT = `조약돌 19개 (${PREMIUM_PRICE_LABEL})`;
