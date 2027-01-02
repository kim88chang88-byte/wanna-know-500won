/*
 * "도리에게 한마디": 이용자가 불편한 점·제안·결제 문의를 사이트 안에서 바로 남기는 운영용 창구예요. (후기와 달리 공개하지 않아요)
 * 화면·서버가 같은 규칙을 써요.
 */

export const FEEDBACK_CATEGORIES = [
  { id: "uncomfortable", label: "불편해요" },
  { id: "suggestion", label: "기능 제안" },
  { id: "payment", label: "결제·환불" },
  { id: "other", label: "기타" },
] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number]["id"];

export const FEEDBACK_STATUSES = [
  { id: "new", label: "새 글" },
  { id: "seen", label: "확인함" },
  { id: "done", label: "처리완료" },
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]["id"];

export const MAX_FEEDBACK_TEXT = 1000;
export const MIN_FEEDBACK_TEXT = 2;
export const MAX_FEEDBACK_CONTACT = 100;

/** 이 창구를 켰는지. 개인정보방침 문구를 대표가 확인한 뒤에 NEXT_PUBLIC_FEEDBACK_ON=1 로 켜요. (꺼져 있으면 버튼도 접수도 없어요) */
export function feedbackEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.NEXT_PUBLIC_FEEDBACK_ON === "1";
}

export const categoryLabel = (id: string): string => FEEDBACK_CATEGORIES.find((c) => c.id === id)?.label ?? id;
export const statusLabel = (id: string): string => FEEDBACK_STATUSES.find((s) => s.id === id)?.label ?? id;
export const isCategory = (v: unknown): v is FeedbackCategory => FEEDBACK_CATEGORIES.some((c) => c.id === v);
export const isStatus = (v: unknown): v is FeedbackStatus => FEEDBACK_STATUSES.some((s) => s.id === v);

/** 줄바꿈은 살리고 제어문자는 지워요. 빈 줄이 너무 많으면 줄여요. */
export function cleanFeedbackText(v: string): string {
  // eslint-disable-next-line no-control-regex
  return v.replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_FEEDBACK_TEXT);
}

export function cleanContact(v: string): string {
  // eslint-disable-next-line no-control-regex
  return v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_FEEDBACK_CONTACT);
}

/** 현재 페이지 경로만 남겨요. 주소 뒤의 ?…, #… 는 버리고(토큰이 들어 있을 수 있어요), 긴 토큰 같은 조각은 :id 로 가려요. */
export function cleanPath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/")) return null;
  const p = raw.split(/[?#]/)[0].slice(0, 160);
  const masked = p.split("/").map((seg) => (/^[A-Za-z0-9_-]{20,}$/.test(seg) ? ":id" : seg)).join("/");
  return masked.replace(/[^\w\-/.:%가-힣]/g, "") || "/";
}

/** 기기 정보는 User-Agent 앞 200자만 남겨요. */
export function cleanUserAgent(raw: string | null | undefined): string | null {
  // eslint-disable-next-line no-control-regex
  const v = (raw ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 200);
  return v || null;
}

export interface FeedbackInput {
  category: FeedbackCategory;
  text: string;
  contact: string | null;
  path: string | null;
}

/** 서버 입력 검사. 종류를 모르거나 글이 너무 짧으면 null. */
export function parseFeedback(raw: unknown): FeedbackInput | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (!isCategory(o.category) || typeof o.text !== "string") return null;
  const text = cleanFeedbackText(o.text);
  if (text.length < MIN_FEEDBACK_TEXT) return null;
  const contact = typeof o.contact === "string" ? cleanContact(o.contact) : "";
  return { category: o.category, text, contact: contact || null, path: cleanPath(o.path) };
}
