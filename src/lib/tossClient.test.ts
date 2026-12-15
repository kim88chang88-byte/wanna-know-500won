import { describe, expect, it } from "vitest";
import { safeReturnPath, tossErrorMessage } from "./tossClient";

describe("safeReturnPath", () => {
  it("같은 사이트 안의 주소만 받아요", () => {
    expect(safeReturnPath("/wallet")).toBe("/wallet");
    expect(safeReturnPath("/chat?room=1")).toBe("/chat?room=1");
  });
  it("바깥 주소·결제 화면·이상한 값은 첫 화면으로", () => {
    expect(safeReturnPath("https://evil.com")).toBe("/");
    expect(safeReturnPath("//evil.com")).toBe("/");
    expect(safeReturnPath("/pay/toss/success")).toBe("/");
    expect(safeReturnPath(null)).toBe("/");
    expect(safeReturnPath("/" + "a".repeat(400))).toBe("/");
  });
});

describe("tossErrorMessage", () => {
  it("취소는 취소라고, 오류는 코드를 붙여요", () => {
    expect(tossErrorMessage({ code: "USER_CANCEL" })).toBe("결제를 취소했어요.");
    expect(tossErrorMessage({ code: "X", message: "문제" })).toBe("문제 (오류 코드: X)");
  });
});
