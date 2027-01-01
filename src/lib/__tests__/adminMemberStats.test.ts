import { describe, expect, it } from "vitest";
import { buildMemberStats, srcPayRates, type MemberInput } from "@/lib/admin/memberStats";

const NOW = new Date("2027-03-01T12:00:00+09:00"); // 한국 시간 2027-03-01(월)
const at = (d: string, t = "12:00:00") => `${d}T${t}+09:00`;
const refOf = (id: string) => `ref_${id}`;

function input(over: Partial<MemberInput> = {}): MemberInput {
  return {
    users: [
      { id: "a", created_at: at("2027-01-04") }, // 가입 56일 전
      { id: "b", created_at: at("2027-01-04") },
      { id: "c", created_at: at("2027-02-20") }, // 9일 전
      { id: "d", created_at: at("2027-02-28") }, // 1일 전
      { id: "e", created_at: at("2027-03-01") }, // 오늘
    ],
    profileIds: new Set(["a", "b", "c"]),
    draws: [
      { user_id: "a", day: "2027-01-05" }, // a: D1
      { user_id: "b", day: "2027-02-10" }, // b: 30일 밖
      { user_id: "c", day: "2027-02-25" }, // c: 5일 뒤(D7 안)
    ],
    chat: [
      { user_id: "a", scope: "d:2027-02-22", free_left: 0, updated_at: at("2027-02-22") },
      { user_id: "a", scope: "d:2027-02-24", free_left: 1, updated_at: at("2027-02-24") },
      { user_id: "a", scope: "d:2027-03-01", free_left: 0, updated_at: at("2027-03-01") },
      { user_id: "d", scope: "d:2027-03-01", free_left: 2, updated_at: at("2027-03-01") },
    ],
    stamps: [],
    pays: [],
    refOf,
    ...over,
  };
}

describe("회원 기준 지표", () => {
  it("활성화: 단계별 명 수", () => {
    const s = buildMemberStats(input(), NOW);
    expect(s.activation).toEqual({ signups: 5, profile: 3, draw: 3, chat: 2 });
  });
  it("재방문: 기간이 안 지난 사람은 계산에서 빼고, D1·D7·D30을 센다", () => {
    const s = buildMemberStats(input(), NOW);
    // D1 대상: 오늘 가입한 e 제외 4명. a(1/5)·d(가입 다음 날 3/1 도란톡)가 다음 날 행동.
    expect(s.cohortTotal.d1).toEqual({ base: 4, n: 2 });
    // D7 대상: a,b,c(9일 전). a(1/5)·c(2/25→5일 뒤) 돌아옴
    expect(s.cohortTotal.d7).toEqual({ base: 3, n: 2 });
    // D30 대상: a,b. a 만(b 의 2/10 행동은 37일 뒤라 30일 밖)
    expect(s.cohortTotal.d30).toEqual({ base: 2, n: 1 });
  });
  it("가입 주(월요일 시작)별로 묶고 최근 주가 위에 온다", () => {
    const s = buildMemberStats(input(), NOW);
    expect(s.cohorts.map((c) => c.week)).toEqual(["2027-03-01", "2027-02-22", "2027-02-15", "2027-01-04"]);
    expect(s.cohorts.find((c) => c.week === "2027-01-04")!.members).toBe(2);
  });
  it("주당 활동일: 최근 4주에 행동한 회원의 평균", () => {
    const s = buildMemberStats(input(), NOW);
    // 최근 28일(2/2~3/1): a 3일(채팅 3일), b 1일(2/10), c 1일(2/25), d 1일(3/1) → 6일·4명... a=3, b=1, c=1, d=1 = 6 → 6/4/4
    expect(s.weekly.activeMembers).toBe(4);
    expect(s.weekly.avgDaysPerWeek).toBe(0.4);
  });
  it("도란톡: 주 2회 이상, 하루 무료 소진 비율", () => {
    const s = buildMemberStats(input(), NOW);
    expect(s.chat.users28).toBe(2);
    // a: 2/22(월주)·2/24 같은 주 → 2일 이상
    expect(s.chat.twicePerWeek).toBe(1);
    expect(s.chat.dailyDays).toBe(4);
    expect(s.chat.dailyExhausted).toBe(2);
    expect(s.chat.exhaustedAny).toBe(1);
  });
  it("구매: 첫 구매 전환·걸린 날·객단가·재구매(기간이 지난 사람만)", () => {
    const pays = [
      { user_ref: "ref_a", amount: 9000, paid_at: at("2027-01-10"), canceled_at: null }, // a 가입 6일 뒤
      { user_ref: "ref_a", amount: 5000, paid_at: at("2027-02-01"), canceled_at: null }, // 22일 뒤 재구매
      { user_ref: "ref_b", amount: 9000, paid_at: at("2027-01-04"), canceled_at: null }, // 당일, 재구매 없음
      { user_ref: "ref_c", amount: 9000, paid_at: at("2027-02-25"), canceled_at: null }, // 5일 전이라 재구매 대상 아님
      { user_ref: "ref_d", amount: 9000, paid_at: at("2027-02-28"), canceled_at: at("2027-02-28") }, // 취소는 제외
      { user_ref: "ref_admin", amount: 99000, paid_at: at("2027-02-01"), canceled_at: null }, // 회원 목록에 없는 결제는 제외
    ];
    const s = buildMemberStats(input({ pays }), NOW);
    expect(s.purchase.payers).toBe(3);
    expect(s.purchase.members).toBe(5);
    expect(s.purchase.orders).toBe(4);
    expect(s.purchase.revenue).toBe(32000);
    expect(s.purchase.avgOrder).toBe(8000);
    // a 6일, b 0일, c 5일 → 정렬 0,5,6
    expect(s.purchase.daysToFirst).toEqual({ median: 5, avg: 3.7, n: 3 });
  });
});

describe("회원 기준 지표 - 재구매·개인정보", () => {
  const NOW2 = NOW;
  it("재구매 30일·60일 분모는 첫 결제가 그 기간 이상 지난 사람만", () => {
    const pays = [
      { user_ref: "ref_a", amount: 9000, paid_at: at("2027-01-10"), canceled_at: null },
      { user_ref: "ref_a", amount: 5000, paid_at: at("2027-02-01"), canceled_at: null },
      { user_ref: "ref_b", amount: 9000, paid_at: at("2027-01-04"), canceled_at: null },
      { user_ref: "ref_c", amount: 9000, paid_at: at("2027-02-25"), canceled_at: null },
    ];
    const s = buildMemberStats(input({ pays }), NOW2);
    expect(s.purchase.repurchase30).toEqual({ base: 2, n: 1 });
    // 첫 결제가 60일 이상 지난 사람이 아직 없다(a 50일, b 56일 전)
    expect(s.purchase.repurchase60).toEqual({ base: 0, n: 0 });
  });
  it("결과 숫자만 담고 회원 번호·결제 참조값이 없다", () => {
    const s = buildMemberStats(input({ pays: [{ user_ref: "ref_a", amount: 9000, paid_at: at("2027-01-10"), canceled_at: null }] }), NOW);
    const json = JSON.stringify(s);
    expect(json).not.toContain("ref_a");
    expect(json).not.toMatch(/"id"|user_id|nickname/);
  });
  it("가입자가 없으면 모두 0·빈 값", () => {
    const s = buildMemberStats({ users: [], profileIds: new Set(), draws: [], chat: [], stamps: [], pays: [], refOf }, NOW);
    expect(s.activation.signups).toBe(0);
    expect(s.weekly.avgDaysPerWeek).toBeNull();
    expect(s.purchase.avgOrder).toBeNull();
    expect(s.cohorts).toEqual([]);
  });
  it("90일보다 오래된 회원은 활성화·코호트에서 빠진다", () => {
    const s = buildMemberStats(input({ users: [{ id: "old", created_at: at("2026-10-01") }, { id: "a", created_at: at("2027-01-04") }] }), NOW);
    expect(s.activation.signups).toBe(1);
    expect(s.members).toBe(2);
  });
});

describe("경로별 가입·결제", () => {
  it("가입 수·결제 건수·비율을 합친다(가입 없는 결제 경로도 남김)", () => {
    const rows = [
      { src: "utm:insta_story", event: "signup", n: 10 },
      { src: "utm:insta_story", event: "draw_done", n: 30 },
      { src: "direct", event: "signup", n: 4 },
    ];
    const pay = [
      { src: "utm:insta_story", orders: 2, amount: 18000 },
      { src: "(경로 모름)", orders: 1, amount: 9000 },
    ];
    const out = srcPayRates(rows, pay);
    expect(out.find((r) => r.src === "utm:insta_story")).toMatchObject({ signup: 10, orders: 2, amount: 18000, rate: 20 });
    expect(out.find((r) => r.src === "direct")).toMatchObject({ signup: 4, orders: 0, rate: 0 });
    expect(out.find((r) => r.src === "(경로 모름)")).toMatchObject({ signup: 0, orders: 1, rate: null });
    expect(out[0].src).toBe("utm:insta_story");
  });
});
