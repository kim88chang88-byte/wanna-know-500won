import { describe, expect, it } from "vitest";
import { filterRows, folderOf, groupByMonth, listFolders } from "../vaultFolders";

const rows = [
  { topic: "health", title: "건강운", created_at: "2026-12-06T13:50:00Z", summary: "산책" },
  { topic: "health", title: "건강운", created_at: "2026-11-28T00:12:00Z", summary: "스트레칭" },
  { topic: "study", title: "2027 신년운", created_at: "2026-12-06T13:41:00Z", summary: null },
  { topic: "general", title: "둘의 궁합", created_at: "2026-12-01T00:00:00Z", summary: null },
];

describe("vaultFolders", () => {
  it("궁합은 따로 묶어요", () => {
    expect(folderOf(rows[3]).key).toBe("compat");
    expect(folderOf({ topic: "zzz", title: "x" }).key).toBe("general");
  });
  it("폴더 목록은 많은 순이에요", () => {
    const l = listFolders(rows);
    expect(l[0].meta.key).toBe("health");
    expect(l[0].count).toBe(2);
    expect(l[0].latest).toBe("12월 6일");
    expect(l.length).toBe(3);
  });
  it("폴더·검색·정렬", () => {
    expect(filterRows(rows, "health", "", false)[0].summary).toBe("산책");
    expect(filterRows(rows, "health", "", true)[0].summary).toBe("스트레칭");
    expect(filterRows(rows, "all", "신년", false)).toHaveLength(1);
  });
  it("월별로 묶어요", () => {
    const g = groupByMonth(filterRows(rows, "all", "", false));
    expect(g.map((x) => x.label)).toEqual(["2026년 12월", "2026년 11월"]);
  });
});
