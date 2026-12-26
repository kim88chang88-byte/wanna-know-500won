import { describe, expect, it } from "vitest";
import { currentExternalTarget, detectInApp, kakaoExternalUrl } from "../inAppBrowser";

describe("detectInApp", () => {
  it("카카오톡·인스타 웹뷰를 알아봐요", () => {
    expect(detectInApp("Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 KAKAOTALK 10.4.3")).toBe("kakaotalk");
    expect(detectInApp("Mozilla/5.0 (Linux; Android 13) Instagram 300.0.0.0 Android")).toBe("instagram");
    expect(detectInApp("Mozilla/5.0 [FBAN/FBIOS;FBAV/400.0]")).toBe("facebook");
    expect(detectInApp("Mozilla/5.0 NAVER(inapp; search; 1000; 12.0)")).toBe("naver");
  });
  it("스레드 앱과 아이폰 앱 웹뷰도 알아봐요", () => {
    expect(detectInApp("Mozilla/5.0 (Linux; Android 14) Barcelona 300.0.0.0 Android")).toBe("threads");
    expect(detectInApp("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Barcelona 300.0")).toBe("threads");
    expect(detectInApp("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148")).toBe("other");
    expect(detectInApp("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1")).toBeNull();
  });
  it("기본 브라우저로 넘길 때 경로와 쿼리를 유지해요", () => {
    expect(currentExternalTarget({ origin: "https://doyusaju.com", pathname: "/invite/abc", search: "?utm_source=insta" })).toBe("https://doyusaju.com/invite/abc?utm_source=insta");
    expect(currentExternalTarget({ origin: "https://doyusaju.com", pathname: "/", search: "" })).toBe("https://doyusaju.com/");
    expect(currentExternalTarget(null)).toBe("https://doyusaju.com/");
  });
  it("일반 브라우저는 아니라고 봐요", () => {
    expect(detectInApp("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit Version/17.0 Mobile Safari/604.1")).toBeNull();
    expect(detectInApp("Mozilla/5.0 (Linux; Android 13) Chrome/120.0 Mobile Safari/537.36")).toBeNull();
    expect(detectInApp("")).toBeNull();
    expect(detectInApp(undefined)).toBeNull();
  });
  it("카카오 바깥 열기 주소를 만들어요", () => {
    expect(kakaoExternalUrl("https://doyusaju.com/")).toBe("kakaotalk://web/openExternal?url=https%3A%2F%2Fdoyusaju.com%2F");
  });
});
