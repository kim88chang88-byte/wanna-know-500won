import { describe, expect, it } from "vitest";
import { concernRoom } from "../concernRooms";
import { AB_GAMES, GAME_IDS, LUCKS, allocResult, gameForVisitor, isValidAlloc, leastLuck, mostLuck } from "../balanceGames";
import { BALANCE_GAME_EVENTS, TRACK_EVENTS, isTrackEvent } from "../visitTrack";

describe("gameForVisitor", () => {
  it("같은 방문자는 항상 같은 게임, 여러 방문자는 3종에 고르게 나뉘어요", () => {
    expect(gameForVisitor("0b7e6c1e-3f0a-4a52-9d57-0e2a8b1c7d11")).toBe(gameForVisitor("0b7e6c1e-3f0a-4a52-9d57-0e2a8b1c7d11"));
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) seen.add(gameForVisitor(`vid-${i}-abcdefghijkl`));
    expect([...seen].sort()).toEqual([...GAME_IDS].sort());
  });
});

describe("A/B 게임 결과", () => {
  it("상담실 질문은 우리가 둔 고민 방 질문이고, 인연→연애·직장→일/진로예요", () => {
    for (const g of Object.values(AB_GAMES)) {
      for (const side of ["a", "b"] as const) {
        const r = g.results[side];
        expect(r.concern).toBe(g.id === "love" ? "love" : "work");
        expect(concernRoom(r.concern!).questions).toContain(r.question);
      }
    }
  });
  it("조건 문구에 세후와 단위(만원)를 밝혀요", () => {
    for (const g of Object.values(AB_GAMES)) for (const t of [g.a, g.b]) expect(t).toMatch(/세후.*만원|만원.*세후/);
  });
});

describe("10만원 운 설계표", () => {
  it("각 1~4만원, 합계 10만원일 때만 올바른 설계예요(44가지)", () => {
    expect(isValidAlloc([1, 2, 3, 4])).toBe(true);
    expect(isValidAlloc([4, 4, 1, 1])).toBe(true);
    expect(isValidAlloc([4, 4, 4, 4])).toBe(false);
    expect(isValidAlloc([1, 1, 1, 1])).toBe(false);
    expect(isValidAlloc([0, 4, 3, 3])).toBe(false);
    expect(isValidAlloc([5, 2, 2, 1])).toBe(false);
    expect(isValidAlloc([2.5, 2.5, 2.5, 2.5])).toBe(false);
    expect(isValidAlloc([1, 2, 3])).toBe(false);
    expect(isValidAlloc("1234")).toBe(false);
    let n = 0;
    for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) for (let d = 1; d <= 4; d++) if (isValidAlloc([a, b, c, d])) n++;
    expect(n).toBe(44);
  });
  it("가장 적게 쓴 운을 고르고, 같으면 건강>연애>재물>성공 순이에요", () => {
    expect(leastLuck([1, 3, 3, 3]).key).toBe("money");
    expect(leastLuck([2, 2, 3, 3]).key).toBe("love");
    expect(leastLuck([3, 3, 2, 2]).key).toBe("health");
    expect(leastLuck([2, 3, 2, 3]).key).toBe("money");
    expect(leastLuck([3, 3, 1, 3]).key).toBe("success");
    expect(leastLuck([2, 2, 2, 4]).key).toBe("love");
  });
  it("가장 많이 쓴 운은 동률이면 성공>재물>연애>건강 순이에요", () => {
    expect(mostLuck([4, 2, 2, 2]).key).toBe("money");
    expect(mostLuck([3, 3, 2, 2]).key).toBe("money");
    expect(mostLuck([2, 2, 3, 3]).key).toBe("success");
  });
  it("상담실·뽑기 연결: 성공→일/진로, 건강→방 없이 일반, 질문은 우리가 둔 것만", () => {
    expect(allocResult([3, 3, 1, 3]).concern).toBe("work");
    expect(allocResult([3, 3, 1, 3]).machine).toBe("machine-success");
    const health = allocResult([3, 3, 3, 1]);
    expect(health.concern).toBeNull();
    expect(health.question).toBeNull();
    expect(health.machine).toBe("machine-health");
    for (const l of LUCKS) if (l.concern) expect(concernRoom(l.concern).questions).toContain(l.question);
  });
});

describe("게임별 측정 이벤트", () => {
  it("게임×단계 이벤트가 서버 허용 목록에 있고 DB 이름 규칙(a-z_ 3~24자)을 지켜요", () => {
    expect(BALANCE_GAME_EVENTS).toHaveLength(18);
    for (const e of BALANCE_GAME_EVENTS) {
      expect(isTrackEvent(e)).toBe(true);
      expect(e).toMatch(/^[a-z_]{3,24}$/);
    }
    expect(TRACK_EVENTS).toContain("balance_alloc_view");
  });
});
