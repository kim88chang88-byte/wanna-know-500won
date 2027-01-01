import { verifySessionToken } from "@/lib/auth/session";

/** 로그인하지 않은 채 /chat 주소로 들어오면 보낼 곳. (홈이 로그인 창을 바로 열어 줘요) */
export const CHAT_LOGIN_REDIRECT = "/?chatLogin=1";

/**
 * 서버가 상담실 화면을 그리기 전에 로그인 쿠키를 확인해요.
 * 로그인이 안 돼 있으면 이동할 주소를, 돼 있으면 null 을 돌려줘요. (상담실 껍데기가 잠깐 보였다 사라지는 현상 방지)
 * 화면 안의 기존 확인(/api/chat)은 그대로 두어서, 세션이 중간에 끊겨도 한 번 더 막아요.
 */
export function chatLoginRedirect(token: string | undefined | null, secret: string | undefined): string | null {
  return verifySessionToken(token, secret) ? null : CHAT_LOGIN_REDIRECT;
}
