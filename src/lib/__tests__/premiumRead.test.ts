import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanReadStat, dwellBucket, readResume, saveResume, scrollStep, summarizeReads } from "@/lib/premiumRead";

const mem = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("프리미엄 읽기 집계", () => {
  it("머문 시간은 10초부터 구간으로 나눈다", () => {
    expect([5, 10, 29, 30, 59, 60, 119, 120, 179, 180, 900].map(dwellBucket)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it("스크롤은 25·50·75·100 단계로만 센다", () => {
    expect([0, 0.2, 0.25, 0.49, 0.5, 0.8, 0.999, 1, 2].map(scrollStep)).toEqual([null, null, 25, 25, 50, 75, 100, 100, 100]);
  });
  it("서버는 정해진 종류와 숫자 범위만 받고, 그 밖의 값은 버린다", () => {
    expect(cleanReadStat({ kind: "view", chapter: 3, bucket: 0 })).toEqual({ kind: "view", chapter: 3, bucket: 0 });
    expect(cleanReadStat({ kind: "scroll", chapter: 3, bucket: 50 })).toEqual({ kind: "scroll", chapter: 3, bucket: 50 });
    expect(cleanReadStat({ kind: "dwell", chapter: 20, bucket: 5 })).toEqual({ kind: "dwell", chapter: 20, bucket: 5 });
    expect(cleanReadStat({ kind: "open", chapter: 0, bucket: 0 })).not.toBeNull();
    for (const bad of [
      { kind: "view", chapter: 0, bucket: 0 }, { kind: "view", chapter: 21, bucket: 0 }, { kind: "scroll", chapter: 3, bucket: 30 },
      { kind: "dwell", chapter: 3, bucket: 0 }, { kind: "open", chapter: 3, bucket: 0 }, { kind: "hack", chapter: 1, bucket: 0 },
      { kind: "view", chapter: 1.5, bucket: 0 }, { kind: "view", chapter: "1", bucket: 0 }, null, "x",
    ]) expect(cleanReadStat(bad), JSON.stringify(bad)).toBeNull();
  });
  it("받는 값은 kind·chapter·bucket 뿐이고, 추가 값(이름·생일 등)은 결과에 실리지 않는다", () => {
    const out = cleanReadStat({ kind: "view", chapter: 2, bucket: 0, birth: "1990-01-01", name: "홍길동", userId: "u1" });
    expect(Object.keys(out ?? {}).sort()).toEqual(["bucket", "chapter", "kind"]);
  });
  it("이어 읽기는 이 기기에만 두고 7일이 지나면 무시한다", () => {
    const s = mem();
    saveResume(s, 7, "2027-01-10");
    expect(readResume(s, "2027-01-10")).toBe(7);
    expect(readResume(s, "2027-01-17")).toBe(7);
    expect(readResume(s, "2027-01-18")).toBeNull();
    saveResume(s, 1, "2027-01-11"); // 첫 쪽은 저장하지 않는다
    expect(readResume(s, "2027-01-11")).toBe(7);
    expect(readResume(mem(), "2027-01-10")).toBeNull();
  });
  it("관리자 집계: 쪽별 열람·스크롤·머문 구간과 끝까지 비율", () => {
    const rows = [
      { day: "2027-01-02", kind: "open", chapter: 0, bucket: 0, n: 10 },
      { day: "2027-01-02", kind: "complete", chapter: 0, bucket: 0, n: 2 },
      { day: "2027-01-02", kind: "resume", chapter: 5, bucket: 0, n: 1 },
      { day: "2027-01-02", kind: "view", chapter: 1, bucket: 0, n: 9 },
      { day: "2027-01-03", kind: "view", chapter: 1, bucket: 0, n: 3 },
      { day: "2027-01-02", kind: "scroll", chapter: 1, bucket: 100, n: 4 },
      { day: "2027-01-02", kind: "dwell", chapter: 1, bucket: 2, n: 5 },
    ];
    const s = summarizeReads(rows);
    expect(s).toMatchObject({ opens: 10, completes: 2, completeRate: 20, resumes: 1 });
    expect(s.chapters[0]).toMatchObject({ views: 12, scroll: { 100: 4 } });
    expect(s.chapters[0].dwell[1]).toBe(5);
    expect(s.chapters[4].resumes).toBe(1);
    expect(summarizeReads([]).completeRate).toBeNull();
  });
  it("방침 초안은 초안·법률 검토 전이라고 밝히고, 실제 방침 페이지에는 아직 반영하지 않았다", () => {
    const d = readFileSync("docs/정책-초안/개인정보방침-프리미엄읽기수집-초안.md", "utf8");
    expect(d).toContain("초안");
    expect(d).toContain("법률 검토를 받지 않았");
    expect(readFileSync("src/app/privacy/page.tsx", "utf8")).not.toContain("스크롤 깊이");
  });
  it("읽기 기록 함수와 표는 개인 식별 값을 받는 칸이 없다", () => {
    const sql = readFileSync("supabase/schema.sql", "utf8");
    const block = sql.slice(sql.indexOf("create table if not exists public.premium_read_stats"), sql.indexOf("revoke all on function public.premium_read_add"));
    expect(block).not.toMatch(/user_id|vid|birth|email/);
    const hook = readFileSync("src/components/premium/useReadTracking.ts", "utf8");
    expect(hook).not.toMatch(/birth|userId|vid\b/);
  });
});
