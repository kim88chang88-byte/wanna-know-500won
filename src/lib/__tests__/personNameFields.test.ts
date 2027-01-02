import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAbout } from "@/lib/chatServer";
import { parsePersonBody, parsePersonRow } from "@/lib/people";
import { composeLabel, resolvePersonName, shortName, splitLabel } from "@/lib/personName";
import { vocative } from "@/lib/callName";

const birth = { calendar: "solar", year: 1990, month: 1, day: 2, gender: "female" };
const row = (label: string, relation?: string | null) => ({ id: "p1", label, relation, calendar: "solar", year: 1990, month: 1, day: 2, is_leap: false, hour: null, minute: null, gender: "female" });

describe("관계와 이름·별명 칸 나누기", () => {
  it("보이는 이름을 합쳐요", () => {
    expect(composeLabel({ relation: "엄마", nickname: "순자" })).toBe("순자(엄마)");
    expect(composeLabel({ relation: "엄마", nickname: null })).toBe("엄마");
    expect(composeLabel({ relation: null, nickname: "민수" })).toBe("민수");
    expect(composeLabel({ relation: null, nickname: null })).toBe("");
  });
  it("예전 한 칸(label)을 둘로 나눠요", () => {
    expect(splitLabel("엄마")).toEqual({ relation: "엄마", nickname: null });
    expect(splitLabel("민수")).toEqual({ relation: null, nickname: "민수" });
    expect(splitLabel("순자(엄마)")).toEqual({ nickname: "순자", relation: "엄마" });
    expect(splitLabel("")).toEqual({ relation: null, nickname: null });
  });
  it("새 칸(relation)이 있든 없든 같은 결과로 읽어요", () => {
    expect(resolvePersonName("순자(엄마)", null)).toEqual({ relation: "엄마", nickname: "순자" });
    expect(resolvePersonName("순자(엄마)", "엄마")).toEqual({ relation: "엄마", nickname: "순자" });
    expect(resolvePersonName("순자", "엄마")).toEqual({ relation: "엄마", nickname: "순자" });
    expect(resolvePersonName("엄마", "엄마")).toEqual({ relation: "엄마", nickname: null });
  });
  it("저장 요청: 두 칸, 한 칸, 옛 형식 모두 받아요", () => {
    expect(parsePersonBody({ relation: "엄마", nickname: "순자", birth })).toMatchObject({ label: "순자(엄마)", relation: "엄마", nickname: "순자" });
    expect(parsePersonBody({ relation: "친구", birth })).toMatchObject({ label: "친구", relation: "친구", nickname: null });
    expect(parsePersonBody({ nickname: "민수", birth })).toMatchObject({ label: "민수", relation: null, nickname: "민수" });
    expect(parsePersonBody({ label: "엄마", birth })).toMatchObject({ label: "엄마", relation: "엄마", nickname: null });
    expect(parsePersonBody({ label: "민수", birth })).toMatchObject({ relation: null, nickname: "민수" });
    expect(parsePersonBody({ birth })).toBeNull();
  });
  it("옛 저장 프로필(label 에 관계 말)이 그대로 보이고 관계로 다뤄요", () => {
    const p = parsePersonRow(row("엄마"));
    expect(p).toMatchObject({ label: "엄마", relation: "엄마", nickname: null });
    expect(parsePersonRow(row("민수"))).toMatchObject({ label: "민수", relation: null, nickname: "민수" });
    expect(parsePersonRow(row("순자(엄마)", "엄마"))).toMatchObject({ label: "순자(엄마)", relation: "엄마", nickname: "순자" });
  });
});

describe("관계 말은 부르는 말로 쓰지 않아요", () => {
  it("채팅 요청: 관계와 이름을 따로 읽어요", () => {
    expect(parseAbout({ name: "순자", relation: "엄마", birth })).toMatchObject({ nickname: "순자", relation: "엄마", name: "순자" });
    expect(parseAbout({ name: "", relation: "친구", birth })).toMatchObject({ nickname: null, relation: "친구", name: "친구" });
    expect(parseAbout({ name: "민수", birth })).toMatchObject({ nickname: "민수", relation: null });
  });
  it("옛 요청(name 에 관계 말)은 관계로 옮겨요", () => {
    expect(parseAbout({ name: "엄마", birth })).toMatchObject({ nickname: null, relation: "엄마" });
    expect(parseAbout({ birth })).toMatchObject({ name: "그 사람" });
  });
  it("짧은 이름: 이름·별명 > 관계, 관계만 있으면 호명은 비어요", () => {
    expect(shortName({ relation: "엄마", nickname: "순자" })).toBe("순자");
    expect(shortName({ relation: "엄마", nickname: null })).toBe("엄마");
    expect(vocative(shortName({ relation: "엄마", nickname: null }))).toBe("");
    expect(vocative("순자")).toBe("순자야");
  });
});

describe("입력 화면이 두 칸이에요", () => {
  const read = (p: string) => readFileSync(p, "utf8");
  it("공용 두 칸 컴포넌트가 관계·이름 칸을 모두 가져요", () => {
    const c = read("src/components/landing/PersonNameFields.tsx");
    expect(c).toContain('data-testid="person-relation"');
    expect(c).toContain('data-testid="person-nickname"');
  });
  it("다른 사람을 만들거나 고치는 곳이 모두 두 칸을 써요", () => {
    for (const f of ["src/components/landing/AddPersonForm.tsx", "src/components/landing/IntakeModal.tsx"]) {
      expect(read(f), f).toContain("PersonNameFields");
    }
    expect(read("src/components/landing/AddPersonForm.tsx")).not.toContain("이름 또는 별명 (예: 엄마");
    expect(read("src/components/landing/IntakeModal.tsx")).not.toContain("나와의 관계나 이름·별명");
  });
  it("채팅은 관계를 따로 보내요", () => {
    expect(read("src/components/chat/ChatApp.tsx")).toContain("relation: useAbout.relation");
  });
  it("AI 로 가는 이름은 이름·별명만(관계는 따로)", () => {
    const m = read("src/components/landing/IntakeModal.tsx");
    expect(m).toContain("cleanNickname(otherNick) ??");
  });
});
