import { describe, expect, it } from "vitest";
import { splitTerms } from "../termGloss";

const terms = (t: string) => splitTerms(t).flatMap((p) => ("term" in p ? [p.term] : []));

describe("splitTerms", () => {
  it("사주 용어를 찾는다", () => {
    expect(terms("월지 술(戌) 정관의 책임감과 일지 해(亥) 겁재의 기운")).toEqual(["월지", "정관", "일지", "겁재"]);
    expect(terms("올해는 정관이 충을 만나 흔들려")).toEqual(["정관", "충"]);
  });
  it("같은 용어는 한 덩어리에서 처음 한 번만", () => {
    expect(terms("정관이 있고 정관이 또 있어")).toEqual(["정관"]);
  });
  it("일상어는 건드리지 않는다", () => {
    expect(terms("그건 상관없어. 충분히 합격할 거야")).toEqual([]);
    expect(terms("나랑 상관 있는 일이야")).toEqual([]);
  });
  it("글이 그대로 이어진다", () => {
    const t = "올해는 정관이 충을 만나";
    expect(splitTerms(t).map((p) => ("term" in p ? p.term : p.text)).join("")).toBe(t);
  });
});
