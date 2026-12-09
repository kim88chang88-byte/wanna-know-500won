import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * 결제대행사(PG) 심사 담당자가 직접 로그인해 결제창을 확인할 수 있게 하는 "심사용 로그인".
 *  - REVIEW_LOGIN_ID, REVIEW_LOGIN_PASSWORD 두 환경변수가 모두 있을 때만 켜져요. 심사가 끝나면 지우면 꺼져요.
 *  - 비밀번호는 서버 환경변수에만 있고 코드·DB 에는 없어요.
 *  - 로그인하면 일반 회원과 똑같은 권한의 "심사 계정"(r_...)이 돼요. 관리자 권한은 없어요.
 */

export const REVIEW_NICK = "심사계정";
const MIN_PASSWORD_LEN = 12;

export interface ReviewConfig {
  id: string;
  password: string;
}

export function reviewConfig(env: Record<string, string | undefined> = process.env): ReviewConfig | null {
  const id = env.REVIEW_LOGIN_ID?.trim();
  const password = env.REVIEW_LOGIN_PASSWORD;
  if (!id || id.length < 4 || !password || password.length < MIN_PASSWORD_LEN) return null;
  return { id, password };
}

function digest(secret: string, label: string, value: string): Buffer {
  return createHmac("sha256", secret).update(`${label}|${value}`).digest();
}

/** 길이가 달라도 같은 시간이 걸리게 해시한 뒤 비교해요. */
export function reviewCredentialsMatch(cfg: ReviewConfig, id: unknown, password: unknown, secret: string): boolean {
  const idOk = timingSafeEqual(digest(secret, "rid", cfg.id), digest(secret, "rid", typeof id === "string" ? id.trim() : ""));
  const pwOk = timingSafeEqual(digest(secret, "rpw", cfg.password), digest(secret, "rpw", typeof password === "string" ? password : ""));
  return idOk && pwOk;
}

/** 심사 계정 회원 번호. 카카오(숫자)·구글(g_)·네이버(n_)·이메일(e_)과 겹치지 않아요. */
export function reviewUserId(secret: string): string {
  return `r_${createHmac("sha256", secret).update("review-user").digest("base64url").slice(0, 22)}`;
}
