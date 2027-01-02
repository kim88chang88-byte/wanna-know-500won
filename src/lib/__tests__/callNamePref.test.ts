import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CALL_NAME_ASKED_KEY, CALL_NAME_KEY, checkCallName, readCallName, wasAskedCallName, withCallName, writeCallName } from "@/lib/callNamePref";

const read = (p: string) => readFileSync(p, "utf8");
const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("불러줄 이름 검사", () => {
  it("한글·영문·숫자 1~10자만 받아요", () => {
    expect(checkCallName("  지수 ")).toEqual({ ok: true, name: "지수" });
    expect(checkCallName("Coco 2")).toEqual({ ok: true, name: "Coco 2" });
    expect(checkCallName("")).toMatchObject({ ok: false });
    expect(checkCallName("가나다라마바사아자차카")).toMatchObject({ ok: false });
    expect(checkCallName("a@b.com")).toMatchObject({ ok: false });
    expect(checkCallName("<b>x</b>")).toMatchObject({ ok: false });
    expect(checkCallName(null)).toMatchObject({ ok: false });
  });
});

describe("호칭 저장과 적용", () => {
  it("저장하면 읽히고, 이름 없이 부르기를 고르면 지워져요(물어봤다는 표시는 남아요)", () => {
    const st = mem();
    expect(readCallName(st)).toBeNull();
    expect(wasAskedCallName(st)).toBe(false);
    writeCallName(st, "달님");
    expect(readCallName(st)).toBe("달님");
    writeCallName(st, null);
    expect(readCallName(st)).toBeNull();
    expect(st.getItem(CALL_NAME_KEY)).toBeNull();
    expect(wasAskedCallName(st)).toBe(true);
    expect(st.getItem(CALL_NAME_ASKED_KEY)).toBe("1");
  });
  it("저장소가 없어도 던지지 않아요", () => {
    expect(readCallName(null)).toBeNull();
    expect(() => writeCallName(null, "지수")).not.toThrow();
  });
  it("정한 이름은 방의 name 으로 들어가고, 다른 사람 방·이름 없음은 그대로예요", () => {
    expect(withCallName({ name: "옛이름" }, "달님").name).toBe("달님");
    expect(withCallName({ other: true, name: "엄마" }, "달님").name).toBe("엄마");
    expect(withCallName({ name: null }, null).name).toBeNull();
    const c = { name: undefined as string | undefined };
    expect(withCallName(c, null)).toBe(c);
  });
});

describe("도란톡 연결", () => {
  const route = read("src/app/api/chat/route.ts");
  it("로그인 닉네임에서 이름을 짐작해 부르지 않아요", () => {
    expect(route).toContain("name: about ? null : ctx.name ?? null,");
    expect(route).not.toMatch(/name:[^\n]*session\.nick/);
  });
  it("첫 진입에 물어보고, 목록과 방 메뉴에서 언제든 바꿔요", () => {
    const home = read("src/components/chat/ChatHome.tsx");
    const app = read("src/components/chat/ChatApp.tsx");
    const sheet = read("src/components/chat/CallNameSheet.tsx");
    expect(home).toContain("!wasAskedCallName(st)");
    expect(home).toContain('data-testid="call-name-open"');
    expect(app).toContain('data-testid="call-name-menu"');
    expect(sheet).toContain("도리가 뭐라고 불러줄까?");
    expect(sheet).toContain("무료 질문 횟수는 줄지 않아");
  });
  it("호칭 저장은 횟수·결제 코드를 건드리지 않아요", () => {
    for (const f of ["src/lib/callNamePref.ts", "src/components/chat/CallNameSheet.tsx"]) expect(read(f)).not.toMatch(/takeQuestion|chatTake|pay\/toss|coin/);
  });
});
