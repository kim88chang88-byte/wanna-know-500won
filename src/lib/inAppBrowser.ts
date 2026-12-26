/**
 * 카카오톡·인스타그램 같은 앱 안에서 열린 브라우저(웹뷰)인지 알아봐요.
 * 구글은 앱 안 웹뷰에서의 로그인을 막기 때문에(disallowed_useragent), 이 경우 구글 버튼 대신 안내를 보여 줘요.
 */
export type InAppKind = "kakaotalk" | "instagram" | "facebook" | "line" | "naver" | "threads" | "other";

export function detectInApp(ua: string | undefined | null): InAppKind | null {
  const s = ua ?? "";
  if (/KAKAOTALK/i.test(s)) return "kakaotalk";
  if (/Instagram/i.test(s)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(s)) return "facebook";
  if (/\bLine\//i.test(s)) return "line";
  if (/NAVER\(inapp/i.test(s)) return "naver";
  // 스레드 앱: 안드로이드는 "Barcelona", 아이폰은 "Barcelona" 또는 "Threads" 표시가 붙어요
  if (/Barcelona\b|\bThreads\b/i.test(s)) return "threads";
  if (/DaumApps|; wv\)/i.test(s)) return "other";
  // 아이폰 앱 안 웹뷰: 사파리·크롬·파이어폭스·엣지와 달리 "Safari/" 표시가 없어요
  if (/iPhone|iPad|iPod/.test(s) && /AppleWebKit/.test(s) && !/Safari\/|CriOS|FxiOS|EdgiOS|OPiOS/.test(s)) return "other";
  return null;
}

/** 기본 브라우저로 넘길 주소: 홈이 아니라 지금 보던 경로와 쿼리(UTM·초대·결과)를 그대로 이어요. 해시는 버려요. */
export function currentExternalTarget(loc: { origin: string; pathname: string; search: string } | null | undefined): string {
  if (!loc) return "https://doyusaju.com/";
  return `${loc.origin}${loc.pathname || "/"}${loc.search || ""}`;
}

/** 카카오톡 안에서는 주소를 기본 브라우저로 넘기는 전용 주소가 있어요. 나머지 앱은 주소 복사로 안내해요. */
export function kakaoExternalUrl(url: string): string {
  return `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`;
}
