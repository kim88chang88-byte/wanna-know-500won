import { describe, expect, it } from "vitest";
import { ageBandOf, buildSignupStats, type SignupRow } from "@/lib/admin/signupStats";
import { createDb } from "@/lib/db/supabase";

const now = new Date("2027-01-10T03:00:00Z"); // 한국 시간 2027-01-10 낮
const row = (created_at: string, profile: SignupRow["profile"]): SignupRow => ({ created_at, profile });

describe("가입자 통계 집계", () => {
  it("나이대: 올해 − 태어난 해로 나누고 이상한 값은 미상", () => {
    expect(ageBandOf(2010, now)).toBe("10대"); // 17
    expect(ageBandOf(2000, now)).toBe("20대"); // 27
    expect(ageBandOf(1997, now)).toBe("30대"); // 30
    expect(ageBandOf(1987, now)).toBe("40대"); // 40
    expect(ageBandOf(1977, now)).toBe("50대+"); // 50
    expect(ageBandOf(1940, now)).toBe("50대+");
    expect(ageBandOf(null, now)).toBe("미상");
    expect(ageBandOf(2024, now)).toBe("미상"); // 3살
    expect(ageBandOf(1800, now)).toBe("미상");
    expect(ageBandOf(1990.5, now)).toBe("미상");
  });

  const rows: SignupRow[] = [
    row("2027-01-10T01:00:00Z", { gender: "female", year: 2000 }),
    row("2027-01-10T02:00:00Z", { gender: "male", year: 1995 }),
    row("2027-01-09T14:59:00Z", { gender: "female", year: 2008 }), // 한국 시간 1/9 23:59
    row("2027-01-09T15:00:00Z", null), // 한국 시간 1/10 00:00 → 1/10
    row("2027-01-04T05:00:00Z", { gender: "male", year: 1960 }),
    row("2026-12-01T05:00:00Z", { gender: "male", year: 1990 }), // 기간 밖
  ];

  it("일별 수는 한국 시간 기준이고 빈 날은 0으로 채워요", () => {
    const s = buildSignupStats(rows, 7, now);
    expect(s.daily).toHaveLength(7);
    expect(s.daily[0].day).toBe("2027-01-04");
    expect(s.daily[6].day).toBe("2027-01-10");
    const by = Object.fromEntries(s.daily.map((d) => [d.day, d.n]));
    expect(by["2027-01-10"]).toBe(3);
    expect(by["2027-01-09"]).toBe(1);
    expect(by["2027-01-04"]).toBe(1);
    expect(by["2027-01-05"]).toBe(0);
  });
  it("기간 밖 가입은 세지 않고 합계가 일별 합과 같아요", () => {
    const s = buildSignupStats(rows, 7, now);
    expect(s.total).toBe(5);
    expect(s.daily.reduce((a, d) => a + d.n, 0)).toBe(s.total);
  });
  it("성별은 프로필 저장자 기준이고 나머지는 '프로필 없음'", () => {
    const s = buildSignupStats(rows, 7, now);
    expect(s.gender).toEqual({ female: 2, male: 2, none: 1 });
    expect(s.withProfile).toBe(4);
  });
  it("나이대 합이 전체 가입자 수와 같고 프로필 없는 사람은 미상", () => {
    const s = buildSignupStats(rows, 7, now);
    expect(s.age).toEqual({ "10대": 1, "20대": 1, "30대": 1, "40대": 0, "50대+": 1, 미상: 1 });
    expect(Object.values(s.age).reduce((a, b) => a + b, 0)).toBe(s.total);
  });
  it("결과에 개인을 알 수 있는 값(회원 번호·생년월일·시각)이 없어요", () => {
    const s = buildSignupStats([{ id: "12345", created_at: "2027-01-10T01:00:00Z", profile: { gender: "female", year: 2000 } }], 7, now);
    const json = JSON.stringify(s);
    expect(json).not.toContain("12345");
    expect(json).not.toContain("2000");
    expect(json).not.toContain("T01:00");
  });
  it("가입자가 없으면 모두 0", () => {
    const s = buildSignupStats([], 30, now);
    expect(s.total).toBe(0);
    expect(s.daily).toHaveLength(30);
    expect(s.withProfile).toBe(0);
  });
});

describe("DB 계층: 가입자+프로필 읽기", () => {
  const cfg = { url: "https://x.supabase.co", serviceKey: "SERVICE" };
  it("프로필이 객체·배열·없음 어느 모양으로 와도 읽어요", async () => {
    const db = createDb(cfg, async (url) => {
      expect(url).toContain("users?select=id,created_at,profiles(gender,year)");
      return new Response(
        JSON.stringify([
          { id: "1", created_at: "2027-01-10T01:00:00Z", profiles: { gender: "female", year: 2000 } },
          { id: "2", created_at: "2027-01-10T02:00:00Z", profiles: [{ gender: "male", year: 1990 }] },
          { id: "3", created_at: "2027-01-10T03:00:00Z", profiles: null },
        ]),
        { status: 200 },
      );
    });
    const out = await db.listSignupProfiles("2027-01-04T00:00:00+09:00");
    expect(out.map((r) => r.profile)).toEqual([{ gender: "female", year: 2000 }, { gender: "male", year: 1990 }, null]);
  });
});
