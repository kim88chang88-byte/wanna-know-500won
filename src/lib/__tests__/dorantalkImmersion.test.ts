import { describe, expect, it } from "vitest";
import type { ChatRoom } from "@/lib/chatRooms";
import { endingCostNote, endingOptions } from "@/lib/chatEnding";
import { isLowMood, moodGreeting, readMood, saveMood, shouldAskMood } from "@/lib/chatMood";
import { closeYesterday, pickYesterday, yesterdayHello } from "@/lib/chatYesterday";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), raw: m };
};
const NOW = new Date("2027-01-02T12:00:00+09:00");
const at = (d: string) => new Date(`${d}T21:00:00+09:00`).getTime();

function room(over: Partial<ChatRoom> = {}, msgs: ChatRoom["msgs"] | null = null): ChatRoom {
  return {
    id: "r1",
    ctx: { kind: "reading", summary: "주제: 연애" },
    title: "연애운",
    chip: "연애운",
    icon: "💗",
    day: "2027-01-01",
    updatedAt: at("2027-01-01"),
    msgs: msgs ?? [
      { role: "user", text: "연락이 뜸해졌어", at: at("2027-01-01") },
      { role: "dori", text: "그럴 수 있어.", at: at("2027-01-01") },
    ],
    ...over,
  } as ChatRoom;
}

describe("기분 체크인", () => {
  it("하루에 한 번만 묻는다(고르거나 건너뛰면 같은 날엔 안 묻는다, 다음 날엔 다시 묻는다)", () => {
    const st = mem();
    expect(shouldAskMood(st, NOW)).toBe(true);
    saveMood(st, 4, NOW);
    expect(shouldAskMood(st, NOW)).toBe(false);
    expect(readMood(st, NOW)).toEqual({ level: 4 });
    expect(shouldAskMood(st, new Date("2027-01-03T09:00:00+09:00"))).toBe(true);
    const st2 = mem();
    saveMood(st2, null, NOW);
    expect(shouldAskMood(st2, NOW)).toBe(false);
    expect(readMood(st2, NOW)).toEqual({ level: null });
  });
  it("저장값은 날짜와 단계뿐이다", () => {
    const st = mem();
    saveMood(st, 2, NOW);
    expect([...st.raw.values()]).toEqual(["2027-01-02|2"]);
  });
  it("힘든 기분은 차분한 인사, 의존을 부추기는 말은 없다", () => {
    expect(isLowMood(1)).toBe(true);
    expect(isLowMood(3)).toBe(false);
    for (const l of [1, 2, 3, 4, 5] as const) {
      const g = moodGreeting(l, "도리");
      expect(g).not.toMatch(/너 없이|나만|매일 와|떠나지/);
      if (l <= 2) expect(g).not.toContain("!");
    }
  });
});

describe("어제 이어보기 카드", () => {
  it("어제 마지막으로 이야기한 방을 고른다", () => {
    expect(pickYesterday([room()], mem(), NOW)?.id).toBe("r1");
  });
  it("지난 대화가 없거나 어제가 아니면 카드를 숨긴다", () => {
    expect(pickYesterday([], mem(), NOW)).toBeNull();
    expect(pickYesterday([room({ updatedAt: at("2026-12-28") })], mem(), NOW)).toBeNull();
    expect(pickYesterday([room({ updatedAt: at("2027-01-02") })], mem(), NOW)).toBeNull();
  });
  it("마음이 힘든 대화, 오늘의 한마디 방, 답을 못 받은 방은 제외한다", () => {
    const heavy = room({}, [
      { role: "user", text: "힘들어", at: at("2027-01-01") },
      { role: "dori", text: "🤍 많이 힘들었구나", at: at("2027-01-01") },
    ]);
    expect(pickYesterday([heavy], mem(), NOW)).toBeNull();
    expect(pickYesterday([room({ ctx: { kind: "daily", summary: "" } })], mem(), NOW)).toBeNull();
    expect(pickYesterday([room({}, [{ role: "user", text: "안녕", at: at("2027-01-01") }])], mem(), NOW)).toBeNull();
  });
  it("숨기기를 누르면 그 대화로는 다시 나오지 않는다", () => {
    const st = mem();
    const r = room();
    closeYesterday(st, r);
    expect(pickYesterday([r], st, NOW)).toBeNull();
  });
  it("카드를 누르면 도리가 어제 주제로 먼저 안부를 묻는다(물어본 글은 쓰지 않는다)", () => {
    const m = yesterdayHello(room());
    expect(m.role).toBe("dori");
    expect(m.text).toContain("어제");
    expect(m.text).toContain("연애운");
    expect(m.text).not.toContain("연락이 뜸해졌어");
  });
});

describe("선택지 엔딩", () => {
  const base = { left: 2, text: "이렇게 볼 수 있어." };
  it("횟수가 남았으면 질문 2개(질문 1번)와 화면 이동 1개(차감 없음)를 준다", () => {
    const o = endingOptions(base);
    expect(o.map((x) => x.id)).toEqual(["more", "todo", "other"]);
    expect(o.filter((x) => x.cost === 1).length).toBe(2);
    expect(o.find((x) => x.id === "other")!.cost).toBe(0);
    expect(o.find((x) => x.id === "other")!.ask).toBeUndefined();
  });
  it("횟수가 없으면 질문 버튼은 없고 '다른 고민'만 남는다", () => {
    expect(endingOptions({ ...base, left: 0 }).map((x) => x.id)).toEqual(["other"]);
  });
  it("마음이 힘든 답·오류·되묻기 답에는 내놓지 않는다", () => {
    expect(endingOptions({ ...base, quiet: true })).toEqual([]);
    expect(endingOptions({ ...base, text: "🤍 많이 힘들었겠다" })).toEqual([]);
    expect(endingOptions({ ...base, error: true })).toEqual([]);
    expect(endingOptions({ ...base, hasChoices: true })).toEqual([]);
  });
  it("차감 안내 문구에 남은 횟수가 들어간다", () => {
    expect(endingCostNote(2)).toContain("질문 1번");
    expect(endingCostNote(2)).toContain("2번 남음");
  });
});
