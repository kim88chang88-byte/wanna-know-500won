import { describe, expect, it } from "vitest";
import { abnormalPageNos, MIN_AI_CHAPTER_CHARS } from "../abnormal";
import type { BookPage, BookSection } from "../types";

const page = (no: number, key: string, locked = false): BookPage => ({ no, key, sections: [{ heading: "h", body: "기본 글", ...(locked ? { locked: true } : {}) } as BookSection] }) as unknown as BookPage;
const sec = (n: number): BookSection[] => [{ heading: "h", body: "가".repeat(n) } as BookSection];
const all = () => true;

describe("abnormalPageNos", () => {
  it("AI 글이 오지 않은 장은 비정상이에요", () => {
    expect(abnormalPageNos([page(5, "nature"), page(6, "elements")], ["nature"], {}, all)).toEqual([5]);
  });
  it("AI 글이 충분히 길면 정상이에요", () => {
    expect(abnormalPageNos([page(5, "nature")], ["nature"], { 5: sec(MIN_AI_CHAPTER_CHARS) }, all)).toEqual([]);
  });
  it("AI 글이 너무 짧으면 비정상이에요", () => {
    expect(abnormalPageNos([page(5, "nature")], ["nature"], { 5: sec(MIN_AI_CHAPTER_CHARS - 1) }, all)).toEqual([5]);
  });
  it("AI 가 쓰지 않는 장·잠긴 장·이번 묶음 밖의 장은 보지 않아요", () => {
    const book = [page(1, "cover"), page(2, "nature", true), page(3, "elements")];
    expect(abnormalPageNos(book, ["cover", "nature"], {}, (k) => k !== "cover")).toEqual([]);
  });
});
