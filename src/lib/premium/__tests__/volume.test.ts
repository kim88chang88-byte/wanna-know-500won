import { describe, expect, it } from "vitest";
import { bookVolume, charsLabel, minutesLabel, pageChars } from "../book/volume";
import type { BookPage } from "../types";

const page = (over: Partial<BookPage> = {}): BookPage => ({ no: 1, key: "k", title: "t", subtitle: "s", lead: "가 나", sections: [{ heading: "제목", body: "하나 둘 셋" }], tables: [], ...over });

describe("book volume", () => {
  it("공백을 빼고 한 줄 소개·소제목·본문을 세요", () => {
    expect(pageChars(page())).toBe(2 + 2 + 4);
  });
  it("쉬운 설명도 세고, 표·그래프 수를 세요", () => {
    const p = page({ explainer: { title: "x", body: "가나다" }, tables: [{ title: "t", rows: [] }], chart: { title: "c", caption: "", points: [], callouts: [] } });
    const v = bookVolume([p, page({ no: 2 })]);
    expect(v.pages).toBe(2);
    expect(v.figures).toBe(2);
    expect(v.chars).toBe(pageChars(p) + 8);
  });
  it("글자 수와 읽는 시간 표기", () => {
    expect(charsLabel(12400)).toBe("약 1.2만 자");
    expect(charsLabel(8420)).toBe("약 8,400자");
    expect(minutesLabel(5000)).toBe("약 10분");
    expect(minutesLabel(10)).toBe("약 1분");
  });
});
