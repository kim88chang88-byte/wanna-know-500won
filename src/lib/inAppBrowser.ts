/**
 * 카카오톡·인스타그램 같은 앱 안에서 열린 브라우저(웹뷰)인지 알아봐요.
 * 구글은 앱 안 웹뷰에서의 로그인을 막기 때문에(disallowed_useragent), 이 경우 구글 버튼 대신 안내를 보여 줘요.
 */
export type InAppKind = "kakaotalk" | "instagram" | "facebook" | "line" | "naver" | "other";

export function detectInApp(ua: string | undefined | null): InAppKind | null {
  const s = ua ?? "";
  if (/KAKAOTALK/i.test(s)) return "kakaotalk";
  if (/Instagram/i.test(s)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(s)) return "facebook";
  if (/\bLine\//i.test(s)) return "line";
  if (/NAVER\(inapp/i.test(s)) return "naver";
  if (/DaumApps|; wv\)/i.test(s)) return "other";
  return null;
}

/** 카카오톡 안에서는 주소를 기본 브라우저로 넘기는 전용 주소가 있어요. 나머지 앱은 주소 복사로 안내해요. */
export function kakaoExternalUrl(url: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
}
