/** 방문 출처·핵심 행동(퍼널) 기록에 쓰는 공용 규칙. 서버와 브라우저가 같이 써요. 입력값(생일·글·이름)은 절대 넣지 않아요. */

const BALANCE_GAMES = ["love", "alloc", "job"] as const;
const BALANCE_STEPS = ["view", "start", "done", "draw", "chat", "close"] as const;
export type BalanceGameEvent = `balance_${(typeof BALANCE_GAMES)[number]}_${(typeof BALANCE_STEPS)[number]}`;
/** 밸런스게임 게임별 단계 이벤트(예: balance_love_view). 위의 balance_* 는 게임 전체 합계로 계속 써요. */
export const BALANCE_GAME_EVENTS: BalanceGameEvent[] = BALANCE_GAMES.flatMap((g) => BALANCE_STEPS.map((s) => `balance_${g}_${s}` as BalanceGameEvent));

export const TRACK_EVENTS = ["bday_read", "draw_start", "draw_done", "login_click", "chat_login_click", "login_done", "signup", "pay_open", "pay_demo", "pay_notify", "share_card", "share_text", "ref_share", "invite_create", "invite_open", "invite_fill", "invite_view", "teaser_draw", "result_chat", "result_premium", "kakao_add", "home_vault", "topic_free", "topic_cta", "premium_start", "premium_preview", "premium_lock", "wallet_guest", "wallet_login", "teaser_ask", "result_ask", "vault_chat", "ask_done", "concern_ask", "concern_free", "home_follow", "result_top", "home_follow_go", "home_follow_new", "home_follow_close", "result_top_go", "result_top_q", "home_consult", "chat_tab", "home_consult_view", "menu_consult", "menu_consult_view", "home_follow_view", "result_top_view", "concern_love", "concern_work", "concern_money", "concern_people", "balance_view", "balance_start", "balance_done", "balance_draw", "balance_chat", "balance_close", "lp_view", "lp_done", "lp_premium", "lp_draw", "lp_chat", "lp_taste", "lp_taste_login", "lp_ask_open", "teaser_ask_open", "welcome_view", "lp_welcome_popup", "welcome_close", "result_top_confirm", "result_top_stay", "result_top_leave", "kakao_view", "kakao_view_result", "kakao_view_chat", "kakao_add_result", "kakao_add_chat", "kakao_add_menu", "kakao_view_vault", "kakao_add_vault", ...BALANCE_GAME_EVENTS] as const;
export type TrackEvent = (typeof TRACK_EVENTS)[number];

/** 관리자 화면에 보여 줄 순서와 이름 */
export const FUNNEL_STEPS: Array<{ key: "visit" | TrackEvent; label: string }> = [
  { key: "visit", label: "방문" },
  { key: "topic_free", label: "주제글→무료 한마디" },
  { key: "topic_cta", label: "주제글→운세 보기" },
  { key: "bday_read", label: "한마디 열람" },
  { key: "teaser_ask", label: "한마디→질문 고름" },
  { key: "teaser_draw", label: "한마디→무료 뽑기" },
  { key: "draw_start", label: "뽑기 시작" },
  { key: "draw_done", label: "뽑기 완료" },
  { key: "result_ask", label: "결과→질문 고름" },
  { key: "result_top", label: "결과 맨 위→도란톡(전체, 옛 기록 포함)" },
  { key: "result_top_go", label: "결과 맨 위→물어보기 버튼" },
  { key: "result_top_q", label: "결과 맨 위→추천 질문" },
  { key: "result_top_confirm", label: "결과 맨 위→도란톡 전 확인 팝업 보임" },
  { key: "result_top_stay", label: "확인 팝업→풀이 계속 읽기(X·바깥 포함)" },
  { key: "result_top_leave", label: "확인 팝업→도란톡으로 넘어가기" },
  { key: "result_chat", label: "결과→도란톡" },
  { key: "vault_chat", label: "보관함→도란톡" },
  { key: "concern_ask", label: "도란톡→고민 질문 고름" },
  { key: "concern_free", label: "도란톡→직접 물어보기 누름" },
  { key: "home_follow", label: "홈 안부→도란톡(전체, 옛 기록 포함)" },
  { key: "home_follow_go", label: "홈 안부→이어서 얘기하기" },
  { key: "home_follow_new", label: "홈 안부→다른 거 물어보기" },
  { key: "home_follow_close", label: "홈 안부 카드 닫기" },
  { key: "home_consult", label: "홈(비로그인) 도란톡 입구 누름" },
  { key: "home_consult_view", label: "홈(비로그인) 도란톡 입구 보임" },
  { key: "menu_consult_view", label: "메뉴판 도란톡 입구 보임" },
  { key: "menu_consult", label: "메뉴판 도란톡 입구 누름" },
  { key: "home_follow_view", label: "홈 안부 카드 보임" },
  { key: "result_top_view", label: "결과 맨 위 상담 입구 보임" },
  { key: "concern_love", label: "고민 고르기: 연애" },
  { key: "concern_work", label: "고민 고르기: 일·진로" },
  { key: "concern_money", label: "고민 고르기: 돈" },
  { key: "concern_people", label: "고민 고르기: 사람 관계" },
  { key: "balance_view", label: "밸런스게임 팝업 노출" },
  { key: "balance_start", label: "밸런스게임 시작(첫 선택)" },
  { key: "balance_done", label: "밸런스게임 결과 도달" },
  { key: "balance_draw", label: "밸런스게임→500원 뽑기" },
  { key: "balance_chat", label: "밸런스게임→도란톡" },
  { key: "balance_close", label: "밸런스게임 닫기" },
  { key: "balance_love_view", label: "밸런스게임[인연 A/B] 팝업 노출" },
  { key: "balance_love_start", label: "밸런스게임[인연 A/B] 시작(첫 선택)" },
  { key: "balance_love_done", label: "밸런스게임[인연 A/B] 결과 도달" },
  { key: "balance_love_draw", label: "밸런스게임[인연 A/B] →500원 뽑기" },
  { key: "balance_love_chat", label: "밸런스게임[인연 A/B] →도란톡" },
  { key: "balance_love_close", label: "밸런스게임[인연 A/B] 닫기" },
  { key: "balance_alloc_view", label: "밸런스게임[10만원 운 설계] 팝업 노출" },
  { key: "balance_alloc_start", label: "밸런스게임[10만원 운 설계] 시작(첫 선택)" },
  { key: "balance_alloc_done", label: "밸런스게임[10만원 운 설계] 결과 도달" },
  { key: "balance_alloc_draw", label: "밸런스게임[10만원 운 설계] →500원 뽑기" },
  { key: "balance_alloc_chat", label: "밸런스게임[10만원 운 설계] →도란톡" },
  { key: "balance_alloc_close", label: "밸런스게임[10만원 운 설계] 닫기" },
  { key: "balance_job_view", label: "밸런스게임[직장 A/B] 팝업 노출" },
  { key: "balance_job_start", label: "밸런스게임[직장 A/B] 시작(첫 선택)" },
  { key: "balance_job_done", label: "밸런스게임[직장 A/B] 결과 도달" },
  { key: "balance_job_draw", label: "밸런스게임[직장 A/B] →500원 뽑기" },
  { key: "balance_job_chat", label: "밸런스게임[직장 A/B] →도란톡" },
  { key: "balance_job_close", label: "밸런스게임[직장 A/B] 닫기" },
  { key: "lp_view", label: "미리보기 랜딩 도착" },
  { key: "lp_done", label: "미리보기 랜딩 생일 입력 완료" },
  { key: "lp_premium", label: "미리보기 랜딩→프리미엄 미리보기" },
  { key: "welcome_view", label: "환영 팝업 노출(로그인)" },
  { key: "lp_welcome_popup", label: "환영 팝업→오늘 운세 보러 가기" },
  { key: "welcome_close", label: "환영 팝업 닫기" },
  { key: "lp_draw", label: "미리보기 랜딩→500원 뽑기" },
  { key: "lp_taste", label: "도란톡 맛보기 질문 선택" },
  { key: "lp_taste_login", label: "맛보기에서 이어서 물어보기" },
  { key: "lp_chat", label: "미리보기 랜딩→도란톡" },
  { key: "chat_tab", label: "하단 도란톡 탭 누름" },
  { key: "ask_done", label: "고른 질문에 답 받음" },
  { key: "result_premium", label: "결과→프리미엄" },
  { key: "kakao_add", label: "카카오 채널 누름(전체)" },
  { key: "kakao_view", label: "카카오 채널 카드 본 사람(전체)" },
  { key: "kakao_view_result", label: "카카오 카드 봄: 결과 끝" },
  { key: "kakao_add_result", label: "카카오 채널 누름: 결과 끝" },
  { key: "kakao_view_chat", label: "카카오 카드 봄: 도란톡" },
  { key: "kakao_add_chat", label: "카카오 채널 누름: 도란톡" },
  { key: "kakao_add_menu", label: "카카오 채널 누름: 메뉴" },
  { key: "kakao_view_vault", label: "카카오 카드 봄: 보관함" },
  { key: "kakao_add_vault", label: "카카오 채널 누름: 보관함" },
  { key: "home_vault", label: "홈→지난 풀이" },
  { key: "premium_start", label: "프리미엄 입력 시작" },
  { key: "premium_preview", label: "프리미엄 미리보기" },
  { key: "premium_lock", label: "프리미엄 잠긴 장 도달" },
  { key: "wallet_guest", label: "지갑(비로그인) 열람" },
  { key: "wallet_login", label: "지갑에서 로그인 클릭" },
  { key: "login_click", label: "로그인 클릭" },
  { key: "chat_login_click", label: "상담 로그인 클릭" },
  { key: "login_done", label: "로그인 완료" },
  { key: "signup", label: "신규 가입" },
  { key: "pay_open", label: "결제하기 클릭" },
  { key: "pay_demo", label: "체험 구매 완료" },
  { key: "pay_notify", label: "결제 알림 신청" },
  { key: "share_card", label: "결과 카드 저장·공유" },
  { key: "share_text", label: "풀이 글 공유" },
  { key: "ref_share", label: "친구 초대 링크 보내기" },
  { key: "invite_create", label: "궁합 초대 링크 만들기" },
  { key: "invite_open", label: "궁합 초대 링크 열기" },
  { key: "invite_fill", label: "궁합 초대 입력 완료" },
  { key: "invite_view", label: "궁합 초대 결과 보기" },
];

export function isTrackEvent(v: unknown): v is TrackEvent {
  return typeof v === "string" && (TRACK_EVENTS as readonly string[]).includes(v);
}

/** 로그인 창이 거쳐 가는 주소는 '어디서 왔는지'가 아니라서 출처로 세지 않아요. */
const LOGIN_HOSTS = ["kauth.kakao.com", "accounts.kakao.com", "accounts.google.com", "nid.naver.com"];

/** 레퍼러 주소에서 도메인만 뽑아요. (경로·검색어는 버려요) 우리 사이트이거나 이상하면 빈 문자열 */
export function refererHost(referrer: string | null | undefined, ownHost: string | null | undefined): string {
  if (!referrer) return "";
  try {
    const h = new URL(referrer).hostname.toLowerCase().replace(/^(www|m|l|mobile)\./, "");
    if (!/^[a-z0-9.-]{3,60}$/.test(h)) return "";
    const own = (ownHost ?? "").toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "");
    if (LOGIN_HOSTS.includes(h)) return "";
    if (own && (h === own || h.endsWith(`.${own}`))) return "";
    return h;
  } catch {
    return "";
  }
}

const cleanTag = (v: unknown): string => (typeof v === "string" ? v.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 30) : "");

/** 처음 온 경로 이름표를 담아 두는 쿠키. 결제가 끝날 때 "이 결제는 어느 경로에서 왔나"를 주문에 적는 데만 써요. 이름표 글자 말고는 아무것도 담지 않아요. */
export const SRC_COOKIE = "wanna500_src";

/** sourceLabel 이 만들 수 있는 모양인지 확인해요. (쿠키 값이나 DB 값을 믿기 전에 한 번 더 걸러요) */
export function isSrcLabel(v: unknown): v is string {
  return typeof v === "string" && /^(friend|direct|utm:[a-z0-9_.-]{1,30}|web:[a-z0-9.-]{3,60})$/.test(v);
}

/** 처음 온 경로 이름. 친구 초대 > utm_source > 레퍼러 도메인 > 직접 접속 */
export function sourceLabel(input: { friend?: unknown; utm?: unknown; host?: unknown }): string {
  if (input.friend === true) return "friend";
  const utm = cleanTag(input.utm);
  if (utm) return `utm:${utm}`;
  const host = typeof input.host === "string" ? input.host.toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 60) : "";
  if (host.length >= 3) return `web:${host}`;
  return "direct";
}
