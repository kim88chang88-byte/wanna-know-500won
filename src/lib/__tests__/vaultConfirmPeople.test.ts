import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { READ_FIRST_VAULT_BODY, READ_FIRST_VAULT_GO } from "../readFirst";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

describe("보관함으로 이동 확인 팝업", () => {
  it("본문은 끝까지 읽기 안내와 보관함 저장 안내를 모두 담아요", () => {
    expect(READ_FIRST_VAULT_BODY).toContain("끝까지");
    expect(READ_FIRST_VAULT_BODY).toContain("보관함에 저장돼 있어");
    expect(READ_FIRST_VAULT_GO).toBe("보관함으로 이동하기");
  });
  it("링크를 눌러도 바로 이동하지 않고 확인 창을 띄우며, 이동은 확인 창에서만 해요", () => {
    const s = read("../../components/landing/VaultSaveBar.tsx");
    expect(s).toContain("e.preventDefault()");
    expect(s).toContain("setConfirm(true)");
    expect(s).toContain('onGo={() => router.push("/vault")}');
    expect(s).toContain("onStay={() => setConfirm(false)}");
    expect(s).toContain("<ReadFirstConfirm");
  });
  it("확인 창 컴포넌트를 재사용해요(본문·버튼 글만 바꿔 씀)", () => {
    const s = read("../../components/landing/ReadFirstConfirm.tsx");
    expect(s).toContain("body ?? readFirstBody(vault)");
    expect(s).toContain("goLabel ?? READ_FIRST_GO");
  });
});

describe("다른 사람 새로 입력 → 기억해 두기", () => {
  it("동의는 한 번(체크 하나)만 받고, 저장 뒤 목록에 바로 반영해요", () => {
    const s = read("../../components/landing/IntakeModal.tsx");
    expect(s).toMatch(/!compat && loggedIn && saveOther && !sameBirth\(savedProfile, input\)/);
    expect(s).not.toContain("saveOther && personOk");
    expect(s).toContain("setPeople((prev) => [person,");
  });
  it("같은 생년월일시면 새로 만들지 않고 이름·관계만 고쳐요", () => {
    const s = read("../../app/api/people/route.ts");
    expect(s).toContain("db.updatePerson(");
    expect(s).toContain("updated: true");
  });
});
