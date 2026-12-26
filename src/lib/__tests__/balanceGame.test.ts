import { describe, expect, it } from "vitest";
import { AFTER_LOGIN_CONCERN_KEY, saveAfterLoginConcern, takeAfterLoginConcern } from "../afterLoginChat";
import { BALANCE_SETS, MIN_VOTES_TO_SHOW, activeSet, findSet, percentOf, popupDelayMs, resultFor, shouldShowBalance, type PopupState } from "../balanceGame";
import { concernRoom } from "../concernRooms";

const base: PopupState = { seen: false, hiddenDay: null, today: "2026-12-26", usedService: false, openNoticePending: false };

describe("balanceGame 질문 세트", () => {
  it("세트 id 는 영문 소문자·숫자이고 서로 달라요(투표 집계 이름표)", () => {
    const ids = BALANCE_SETS.map((s) => s.id);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]{1,12}$/);
    expect(new Set(ids).size).toBe(ids.length);
    expect(findSet("w1")?.questions).toHaveLength(3);
    expect(findSet("nope")).toBeNull();
    expect(activeSet(new Date("2026-12-26")).questions).toHaveLength(3);
  });
  it("실존 인물 이름 없이 장면으로만 묻고, 각 선택지에 태그가 있어요", () => {
    for (const s of BALANCE_SETS) for (const q of s.questions) for (const o of [q.a, q.b]) {
      expect(o.text.length).toBeGreaterThan(5);
      expect(["real", "heart"]).toContain(o.tag);
    }
  });
});

describe("percentOf", () => {
  it("투표가 모자라면 비율을 숨겨요(시드값을 쓰지 않아요)", () => {
    expect(percentOf(null, "a")).toBeNull();
    expect(percentOf({ a: 5, b: 5 }, "a")).toBeNull();
    expect(percentOf({ a: MIN_VOTES_TO_SHOW - 1, b: 0 }, "a")).toBeNull();
  });
  it("충분하면 반올림한 비율을 줘요", () => {
    expect(percentOf({ a: 30, b: 70 }, "a")).toBe(30);
    expect(percentOf({ a: 30, b: 70 }, "b")).toBe(70);
    expect(percentOf({ a: 1, b: 2 }, "a")).toBeNull();
    expect(percentOf({ a: 20, b: 20 }, "b")).toBe(50);
  });
});

describe("resultFor", () => {
  const set = BALANCE_SETS[0];
  it("현실 선택이 2개 이상이면 현실파, 아니면 마음파예요", () => {
    // 1번 B(real), 2번 A(real), 3번 B(heart)
    expect(resultFor(set, ["b", "a", "b"]).tag).toBe("real");
    expect(resultFor(set, ["a", "b", "b"]).tag).toBe("heart");
  });
  it("상담실 질문은 마지막 선택을 따라가고, 우리가 둔 고민 방 질문이에요", () => {
    const money = resultFor(set, ["a", "b", "a"]);
    expect(money.concern).toBe("money");
    expect(concernRoom("money").questions).toContain(money.question);
    const love = resultFor(set, ["b", "a", "b"]);
    expect(love.concern).toBe("love");
    expect(concernRoom("love").questions).toContain(love.question);
  });
});

describe("shouldShowBalance", () => {
  it("첫 방문자에게만, 오늘 숨기지 않았고 다른 안내가 없을 때 보여요", () => {
    expect(shouldShowBalance(base)).toBe(true);
    expect(shouldShowBalance({ ...base, seen: true })).toBe(false);
    expect(shouldShowBalance({ ...base, hiddenDay: "2026-12-26" })).toBe(false);
    expect(shouldShowBalance({ ...base, hiddenDay: "2026-12-25" })).toBe(true);
    expect(shouldShowBalance({ ...base, usedService: true })).toBe(false);
    expect(shouldShowBalance({ ...base, openNoticePending: true })).toBe(false);
  });
  it("SNS 유입(UTM)은 더 빨리 띄워요", () => {
    expect(popupDelayMs("?utm_source=insta")).toBeLessThan(popupDelayMs(""));
  });
});

describe("밸런스게임 → 로그인 뒤 상담실", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  };
  it("저장한 고민 방과 질문을 한 번만 꺼내요", () => {
    const st = mem();
    const q = concernRoom("money").questions[1];
    saveAfterLoginConcern(st, "money", q, 1000);
    expect(takeAfterLoginConcern(st, 2000)).toEqual({ key: "money", ask: q });
    expect(takeAfterLoginConcern(st, 2000)).toBeNull();
  });
  it("20분이 지났거나 우리가 정한 질문이 아니면 버려요", () => {
    const st = mem();
    saveAfterLoginConcern(st, "love", concernRoom("love").questions[0], 0);
    expect(takeAfterLoginConcern(st, 21 * 60 * 1000)).toBeNull();
    st.setItem(AFTER_LOGIN_CONCERN_KEY, JSON.stringify({ key: "love", ask: "아무 말이나", at: 0 }));
    expect(takeAfterLoginConcern(st, 1000)).toBeNull();
  });
});
