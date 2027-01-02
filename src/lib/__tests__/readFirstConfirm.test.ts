import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TRACK_EVENTS } from "@/lib/visitTrack";
import { READ_FIRST_GO, READ_FIRST_STAY, READ_FIRST_TITLE, readFirstBody } from "@/lib/readFirst";

const popup = readFileSync("src/components/landing/ReadFirstConfirm.tsx", "utf8");
const next = readFileSync("src/components/landing/NextSteps.tsx", "utf8");
const intake = readFileSync("src/components/landing/IntakeModal.tsx", "utf8");
const top = next.slice(next.indexOf("export function TopChatEntry"));
const bottom = next.slice(next.indexOf("export default function NextSteps"), next.indexOf("export function TopChatEntry"));

describe("도란톡으로 넘어가기 전 확인 창", () => {
  it("문구가 정해진 그대로예요", () => {
    expect(READ_FIRST_TITLE).toBe("풀이를 다 읽었어?");
    expect(READ_FIRST_STAY).toBe("풀이 계속 읽기");
    expect(READ_FIRST_GO).toBe("도란톡으로 넘어가기");
    expect(readFirstBody("saved")).toBe("도란톡으로 넘어가기 전에 풀이를 끝까지 읽어 보는 걸 추천해. 바로 넘어가고 싶으면 괜찮아. 이 풀이는 보관함에 저장돼 있어서 언제든 다시 볼 수 있어.");
  });
  it("보관함에 저장되지 않았으면 '저장돼 있어'라고 말하지 않아요", () => {
    expect(readFirstBody("none")).not.toContain("저장돼 있어");
    expect(readFirstBody("none")).toContain("저장하기");
    expect(readFirstBody("saving")).not.toContain("저장돼 있어");
  });
  it("계속 읽기·X·바깥 영역·Esc 는 모두 창만 닫고, 넘어가기만 이동해요", () => {
    expect(popup).toMatch(/data-testid="readfirst-backdrop"[^>]*onClick=\{onStay\}/);
    expect(popup).toMatch(/data-testid="readfirst-x" onClick=\{onStay\}/);
    expect(popup).toMatch(/data-testid="readfirst-stay"\s+onClick=\{onStay\}/);
    expect(popup).toMatch(/data-testid="readfirst-go"\s+onClick=\{onGo\}/);
    expect(popup).toContain('e.key === "Escape"');
    expect(popup).toContain("stayRef.current()");
    // 창 안쪽을 눌러도 바깥 닫기가 되지 않게
    expect(popup).toContain("onClick={(e) => e.stopPropagation()}");
    // 이동(onGo)은 넘어가기 버튼에서만
    expect(popup.match(/onClick=\{onGo\}/g)?.length).toBe(1);
    expect(popup.match(/onClick=\{onStay\}/g)?.length).toBe(3);
  });
  it("모바일·접근성: 포털, dialog, 제목 연결, 스크롤 잠금, 초점, 터치 크기", () => {
    expect(popup).toContain("createPortal");
    expect(popup).toContain('role="dialog"');
    expect(popup).toContain('aria-modal="true"');
    expect(popup).toContain('aria-labelledby="readfirst-title"');
    expect(popup).toContain('aria-describedby="readfirst-body"');
    expect(popup).toContain('document.body.style.overflow = "hidden"');
    expect(popup).toContain("document.body.style.overflow = prev");
    expect(popup).toContain("data-readfirst-first");
    expect(popup).toContain("preventScroll: true");
    expect(popup).toMatch(/h-11 w-11/);
    expect(popup).toMatch(/min-h-\[52px\]/);
    expect(popup).toMatch(/min-h-\[48px\]/);
    expect(popup).toMatch(/max-h-\[calc\(100dvh-2rem\)\]/);
    expect(popup).toContain("overflow-y-auto");
  });
});

describe("풀이 위 '물어보기' 입구(TopChatEntry)", () => {
  it("물어보기 버튼·도리 얼굴·추천 질문 세 곳 모두 바로 이동하지 않고 확인 창을 먼저 띄워요", () => {
    expect(top).toMatch(/<DoriOnButton[^>]*onClick=\{\(\) => confirm\(\)\}/);
    expect(top).toMatch(/data-testid="top-chat-go" onClick=\{\(e\) => confirm\(undefined, e\.currentTarget\)\}/);
    expect(top).toMatch(/data-testid="top-chat-ask" onClick=\{\(e\) => confirm\(ask\.questions\[0\], e\.currentTarget\)\}/);
    expect(top).not.toMatch(/onClick=\{\(\) => go\(/);
  });
  it("넘어가기를 누를 때만 기존 이동(질문 프리필·맥락 저장·/chat)을 해요", () => {
    expect(top).toMatch(/<ReadFirstConfirm vault=\{vault\} onStay=\{stay\} onGo=\{\(\) => go\(pending\.q\)\} \/>/);
    const goFn = top.slice(top.indexOf("const go = "), top.indexOf("return (", top.indexOf("const go = ")));
    expect(goFn).toContain("saveChatCtx(chat, q)");
    expect(goFn).toContain('router.push("/chat")');
    // 확인 창을 띄우거나 닫는 동안에는 이동하지 않아요
    const confirmFn = top.slice(top.indexOf("const confirm = "), top.indexOf("const stay = "));
    expect(confirmFn).not.toContain("router.push");
    const stayFn = top.slice(top.indexOf("const stay = "), top.indexOf("const go = "));
    expect(stayFn).not.toContain("router.push");
    expect(stayFn).not.toContain("saveChatCtx");
  });
  it("닫으면 눌렀던 버튼으로 초점을 돌려주되 화면은 움직이지 않아요", () => {
    expect(top).toContain("focus({ preventScroll: true })");
    expect(top).toContain("opener.current");
  });
  it("풀이 끝의 '이어지는 이야기'와 다른 진입은 건드리지 않았어요", () => {
    expect(bottom).toContain("const go = (q?: string) => {");
    expect(bottom).toContain("<AskButtons questions={ask.questions.slice(1)} onPick={go} dori />");
    expect(bottom).toContain('onClick={() => go()}');
    expect(bottom).not.toContain("ReadFirstConfirm");
    for (const f of ["PreviewLanding", "ChatTaste", "HomeChatFollowup", "MonthCard", "SituationCard"]) {
      expect(readFileSync(`src/components/landing/${f}.tsx`, "utf8")).not.toContain("ReadFirstConfirm");
    }
  });
  it("결과 화면은 보관함 저장 상태를 넘겨서 확인 창이 사실대로 말해요", () => {
    expect(intake).toContain("onStatus={setVaultStatus}");
    expect(intake).toMatch(/vault=\{vaultStatus === "saved" \? "saved" : vaultStatus === "saving" \? "saving" : "none"\}/);
  });
  it("측정 이벤트: 보임·계속 읽기·넘어가기를 구분해요", () => {
    for (const e of ["result_top_confirm", "result_top_stay", "result_top_leave"]) {
      expect(TRACK_EVENTS).toContain(e);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
    }
    expect(top).toContain('track("result_top_confirm")');
    expect(top).toContain('track("result_top_stay")');
    expect(top).toContain('track("result_top_leave")');
  });
});
