import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TRACK_EVENTS } from "@/lib/visitTrack";
import {
  markWelcomeHidden,
  markWelcomeShown,
  readWelcomeState,
  seoulDay,
  shouldShowWelcome,
  WELCOME_BODY,
  WELCOME_HIDE_KEY,
  WELCOME_SHOWN_KEY,
  WELCOME_TITLE,
  welcomeBlocked,
} from "@/lib/welcomePopup";

function mem(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}
const at = (iso: string) => Date.parse(iso);

describe("환영 팝업: 언제 보여 줄까", () => {
  it("로그아웃 상태에서는 어떤 경우에도 안 보여요", () => {
    const st = mem();
    expect(shouldShowWelcome(readWelcomeState(st, false, at("2027-01-02T03:00:00Z")))).toBe(false);
    expect(shouldShowWelcome({ loggedIn: false, today: "2027-01-03", shownDay: null, hideDay: null })).toBe(false);
  });
  it("로그인했고 처음이면 보여 줘요", () => {
    expect(shouldShowWelcome(readWelcomeState(mem(), true, at("2027-01-02T03:00:00Z")))).toBe(true);
  });
  it("하루에 한 번: 보여 준 날에는 다시 안 떠요(닫기만 눌러도)", () => {
    const st = mem();
    const now = at("2027-01-02T03:00:00Z"); // 한국 12시
    markWelcomeShown(st, now);
    expect(st.m.get(WELCOME_SHOWN_KEY)).toBe("2027-01-02");
    expect(shouldShowWelcome(readWelcomeState(st, true, now + 3600_000))).toBe(false);
    // 다음 날(한국 시간)에는 다시 보여 줘요
    expect(shouldShowWelcome(readWelcomeState(st, true, at("2027-01-02T15:01:00Z")))).toBe(true);
  });
  it("오늘 하루 보지 않기: 한국 날짜 기준으로 그날만 숨겨요", () => {
    const st = mem();
    const now = at("2027-01-02T14:30:00Z"); // 한국 23:30
    markWelcomeHidden(st, now);
    expect(st.m.get(WELCOME_HIDE_KEY)).toBe("2027-01-02");
    expect(shouldShowWelcome(readWelcomeState(st, true, at("2027-01-02T14:59:00Z")))).toBe(false); // 한국 23:59
    expect(shouldShowWelcome(readWelcomeState(st, true, at("2027-01-02T15:00:00Z")))).toBe(true); // 한국 00:00 다음 날
  });
  it("한국 날짜 계산(UTC 자정 전후)", () => {
    expect(seoulDay(at("2027-01-01T14:59:59Z"))).toBe("2027-01-01");
    expect(seoulDay(at("2027-01-01T15:00:00Z"))).toBe("2027-01-02");
  });
  it("저장소를 못 쓰면(null·예외) 처음인 것으로 보고 멈추지 않아요", () => {
    expect(shouldShowWelcome(readWelcomeState(null, true))).toBe(true);
    const bad = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(() => readWelcomeState(bad, true)).not.toThrow();
    expect(() => markWelcomeShown(bad)).not.toThrow();
    expect(() => markWelcomeHidden(bad)).not.toThrow();
  });
  it("다른 창이 떠 있으면 기다려요(겹치지 않아요)", () => {
    expect(welcomeBlocked(true, false)).toBe(true);
    expect(welcomeBlocked(false, true)).toBe(true);
    expect(welcomeBlocked(false, false)).toBe(false);
  });
});

describe("환영 팝업: 화면 코드", () => {
  const popup = readFileSync("src/components/landing/WelcomePopup.tsx", "utf8");
  const landing = readFileSync("src/components/landing/Landing.tsx", "utf8");
  it("문구가 정해진 그대로예요", () => {
    expect(WELCOME_TITLE).toBe("도유사주에 오신 걸 환영해요");
    expect(WELCOME_BODY).toBe("다섯 친구가 새해 인사를 전해요. 오늘의 운세부터 가볍게 확인해 보세요.");
    expect(popup).toContain("오늘 운세 보러 가기");
    expect(popup).toContain("오늘 하루 보지 않기");
    expect(popup).toContain("닫기");
  });
  it("닫는 길: 오른쪽 위 X, 아래 닫기, 배경, Esc 모두 같은 close 를 써요", () => {
    expect(popup).toContain('data-testid="welcome-x"');
    expect(popup).toContain('data-testid="welcome-close"');
    expect(popup).toContain('data-testid="welcome-backdrop"');
    expect(popup).toMatch(/e\.key === "Escape"/);
    expect(popup).toMatch(/onClick=\{\(\) => close\(\)\}/);
    // 체크하고 닫으면 오늘 숨김 기록
    expect(popup).toMatch(/if \(skipToday\) markWelcomeHidden/);
  });
  it("접근성: dialog·aria-modal·제목 연결·스크롤 잠금·초점·44px 터치", () => {
    expect(popup).toContain('role="dialog"');
    expect(popup).toContain('aria-modal="true"');
    expect(popup).toContain('aria-labelledby="welcome-title"');
    expect(popup).toContain('aria-label="환영 팝업 닫기"');
    expect(popup).toContain('document.body.style.overflow = "hidden"');
    expect(popup).toContain("data-welcome-first");
    expect(popup).toMatch(/h-11 w-11/);
    expect(popup).toMatch(/max-h-\[calc\(100dvh-2rem\)\]/);
    expect(popup).toContain("overflow-y-auto");
  });
  it("로그인한 사람에게만 렌더하고, 다른 모달이 있으면 기다려요", () => {
    expect(landing).toMatch(/\{authReady && user && \(\s*<WelcomePopup/);
    expect(landing).toMatch(/modalOpen=\{Boolean\(intake \|\| loginOpen/);
    expect(popup).toContain("document.querySelector('[role=\"dialog\"]')");
  });
  it("오늘 운세로는 홈이 ?pick= 으로 여는 것과 같은 자판기로 가요", () => {
    expect(landing).toContain("setStartKey(WELCOME_GO_MACHINE)");
    expect(readFileSync("src/lib/welcomePopup.ts", "utf8")).toContain('WELCOME_GO_MACHINE = "machine-success"');
  });
  it("측정 이벤트가 등록돼 있고 모양이 맞아요", () => {
    for (const e of ["welcome_view", "lp_welcome_popup", "welcome_close"]) {
      expect(TRACK_EVENTS).toContain(e);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
    }
  });
  it("사진은 검은 모서리를 잘라 낸 파일이고, 시안·원본은 배포 폴더에 없어요", () => {
    expect(popup).toContain("/images/welcome-popup.webp");
    expect(existsSync("public/images/welcome-popup.webp")).toBe(true);
    expect(existsSync("public/images/welcome_popup_mockup.jpg")).toBe(false);
    expect(existsSync("public/images/54806_29_5p85.jpg")).toBe(false);
    expect(existsSync("docs/design/welcome-popup/welcome-popup-mockup.jpg")).toBe(true);
  });
});
