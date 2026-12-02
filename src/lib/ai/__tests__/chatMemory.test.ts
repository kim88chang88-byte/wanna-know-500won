import { describe, expect, it } from "vitest";
import { memoryFacts, mergeMemory, parseMemItems, parseMemory, MEMORY_MAX_ITEMS } from "../chatMemory";

const NOW = Date.UTC(2026, 11, 3);
describe("chatMemory", () => {
  it("메모를 합치고 같은 뜻은 한 줄로 둬요", () => {
    const a = mergeMemory([], ["여자친구와 헤어졌다"], "연애운", "r1", NOW);
    const b = mergeMemory(a, ["여자친구와 헤어졌다."], "연애운", "r1", NOW + 1000);
    expect(b).toHaveLength(1);
  });
  it("90일이 지난 메모와 모양이 틀린 항목은 버려요", () => {
    const old = { id: "a", text: "옛일", src: "x", room: "r", at: NOW - 100 * 86_400_000 };
    expect(parseMemory([old, { id: 1 }, null], NOW)).toEqual([]);
  });
  it("메모는 12개까지만 둬요", () => {
    let list = parseMemory([], NOW);
    for (let i = 0; i < 20; i++) list = mergeMemory(list, [`전혀 다른 일 ${"가나다라마바사아자차카타파하"[i % 14]}${i}${"ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊ"[i % 10]}번째 큰 사건`], "방", "r", NOW + i);
    expect(list.length).toBeLessThanOrEqual(MEMORY_MAX_ITEMS);
  });
  it("도리에게는 시기·출처·내용과 사용 규칙을 넘기고, 없으면 넘기지 않아요", () => {
    expect(memoryFacts([], NOW)).toBeNull();
    const f = memoryFacts([{ id: "a", text: "여자친구와 헤어졌다", src: "연애운", room: "r", at: NOW - 30 * 86_400_000 }], NOW) as { 메모: Array<{ 언제: string }>; 사용규칙: string[] };
    expect(f.메모[0].언제).toBe("한 달쯤 전");
    expect(f.사용규칙.length).toBeGreaterThan(3);
  });
  it("AI가 돌려준 항목에서 번호 같은 것은 거르고 3개까지만 써요", () => {
    expect(parseMemItems({ items: ["계좌 110-123-456789 입금", "이직 준비 중이다", "a", "b", "c"] })).toEqual(["이직 준비 중이다", "a", "b"]);
    expect(parseMemItems({ items: [1] })).toBeNull();
  });
});

import { memoryUseNote } from "../chat";
describe("memoryUseNote", () => {
  it("몸·마음 상태를 말하면 조심스러운 질문으로 잇게 하고, 단정은 막아요", () => {
    const n = memoryUseNote("요즘 너무 정신적으로 힘든데 원인이 뭘까?");
    expect(n).toContain("혹시");
    expect(n).toContain("단정");
  });
  it("이어지지 않는 질문에는 말하지 않게 해요", () => {
    expect(memoryUseNote("올해 재물운 알려줘")).toContain("이어질 때만");
  });
});
