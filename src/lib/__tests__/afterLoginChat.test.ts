import { describe, expect, it } from "vitest";
import { AFTER_LOGIN_CHAT_TTL_MS, AFTER_LOGIN_GO_CHAT_KEY, clearAfterLoginChat, saveAfterLoginChat, saveAfterLoginGoChat, takeAfterLoginChat, takeAfterLoginGoChat, concernFromSearch, peekAfterLoginConcern, saveAfterLoginConcern, takeAfterLoginConcern, withConcernParam } from "../afterLoginChat";
import { CONCERN_KEYS, concernRoom, concernSummary } from "../concernRooms";
import { roomCharacter } from "../chatRooms";
import { DAILY_QUESTIONS } from "../chatQuestions";

function mem() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

describe("로그인 뒤 상담실 이어가기", () => {
  it("저장한 한마디를 한 번만 꺼낼 수 있다", () => {
    const s = mem();
    saveAfterLoginChat(s, { kind: "daily", summary: "오늘의 한마디: 좋은 날" }, undefined, 1000);
    expect(takeAfterLoginChat(s, 2000)).toEqual({ ctx: { kind: "daily", summary: "오늘의 한마디: 좋은 날" } });
    expect(takeAfterLoginChat(s, 2000)).toBeNull();
  });
  it("고른 추천 질문도 함께 꺼내고, 우리가 놓은 질문이 아니면 버린다", () => {
    const s = mem();
    saveAfterLoginChat(s, { kind: "daily", summary: "x" }, DAILY_QUESTIONS[1], 1000);
    expect(takeAfterLoginChat(s, 2000)?.ask).toBe(DAILY_QUESTIONS[1]);
    saveAfterLoginChat(s, { kind: "daily", summary: "x" }, "아무 말", 1000);
    expect(takeAfterLoginChat(s, 2000)).toEqual({ ctx: { kind: "daily", summary: "x" } });
  });
  it("20분이 지나면 버린다", () => {
    const s = mem();
    saveAfterLoginChat(s, { kind: "daily", summary: "x" }, undefined, 0);
    expect(takeAfterLoginChat(s, AFTER_LOGIN_CHAT_TTL_MS + 1)).toBeNull();
  });
  it("깨진 값은 null", () => {
    const s = mem();
    s.setItem("wanna500:after-login-chat:v1", "{oops");
    expect(takeAfterLoginChat(s)).toBeNull();
  });
});

describe("하단 메뉴 도유상담실로 로그인한 뒤 이동", () => {
  it("표시를 한 번만 꺼낼 수 있다", () => {
    const s = mem();
    saveAfterLoginGoChat(s, 1000);
    expect(takeAfterLoginGoChat(s, 2000)).toBe(true);
    expect(takeAfterLoginGoChat(s, 2000)).toBe(false);
  });
  it("20분이 지났거나 시계가 거꾸로 가면 버린다", () => {
    const s = mem();
    saveAfterLoginGoChat(s, 0);
    expect(takeAfterLoginGoChat(s, AFTER_LOGIN_CHAT_TTL_MS + 1)).toBe(false);
    saveAfterLoginGoChat(s, 5000);
    expect(takeAfterLoginGoChat(s, 1000)).toBe(false);
  });
  it("표시가 없거나 깨졌으면 false", () => {
    const s = mem();
    expect(takeAfterLoginGoChat(s)).toBe(false);
    s.setItem(AFTER_LOGIN_GO_CHAT_KEY, "{oops");
    expect(takeAfterLoginGoChat(s)).toBe(false);
    expect(takeAfterLoginGoChat(null)).toBe(false);
  });
  it("로그인 창을 닫으면(clear) 한마디 이어가기와 상담실 이동 표시가 모두 지워진다", () => {
    const s = mem();
    saveAfterLoginChat(s, { kind: "daily", summary: "x" }, undefined, 1000);
    saveAfterLoginGoChat(s, 1000);
    clearAfterLoginChat(s);
    expect(takeAfterLoginChat(s, 1500)).toBeNull();
    expect(takeAfterLoginGoChat(s, 1500)).toBe(false);
  });
  it("한마디 꺼내기는 상담실 이동 표시를 건드리지 않는다", () => {
    const s = mem();
    saveAfterLoginChat(s, { kind: "daily", summary: "x" }, undefined, 1000);
    saveAfterLoginGoChat(s, 1000);
    expect(takeAfterLoginChat(s, 1500)).not.toBeNull();
    expect(takeAfterLoginGoChat(s, 1500)).toBe(true);
  });
});

describe("기본 브라우저로 넘길 때의 상담 질문", () => {
  const q = concernRoom("work").questions[2];

  it("주소에는 고민 이름과 번호만 실려요", () => {
    const url = withConcernParam("https://www.doyusaju.com/?utm_source=ig", { key: "work", ask: q });
    expect(url).toBe("https://www.doyusaju.com/?utm_source=ig&ask=work-2");
    expect(concernFromSearch(new URL(url).search)).toEqual({ key: "work", ask: q });
  });

  it("정해 둔 것이 아니면 무시해요", () => {
    expect(withConcernParam("https://www.doyusaju.com/", null)).toBe("https://www.doyusaju.com/");
    expect(withConcernParam("https://www.doyusaju.com/", { key: "work", ask: "아무 말" })).toBe("https://www.doyusaju.com/");
    for (const s of ["", "?ask=work-9", "?ask=health-0", "?ask=work", "?ask=%3Cx%3E"]) expect(concernFromSearch(s)).toBeNull();
  });

  it("보기만 하면 저장한 것이 남아 있어요", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
    saveAfterLoginConcern(store, "work", q, 1000);
    expect(peekAfterLoginConcern(store, 2000)).toEqual({ key: "work", ask: q });
    expect(takeAfterLoginConcern(store, 2000)).toEqual({ key: "work", ask: q });
    expect(peekAfterLoginConcern(store, 2000)).toBeNull();
  });
});

describe("팝업 버튼의 상담가 이름", () => {
  it("버튼에 적는 이름과 실제 방의 상담가가 같아요", () => {
    for (const key of CONCERN_KEYS) expect(roomCharacter({ kind: "reading", concern: key, summary: concernSummary(key) }).name).toBe(concernRoom(key).who);
  });
});
