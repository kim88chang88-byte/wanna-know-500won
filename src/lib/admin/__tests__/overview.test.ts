import { describe, expect, it } from "vitest";
import { buildOverview } from "../overview";

const now = new Date("2026-12-01T03:00:00+09:00"); // KST 12-01
const base = {
  days: 30,
  now,
  daily: [] as Array<{ day: string; visitors: number; fresh: number }>,
  signups: [] as Array<{ created_at: string }>,
  draws: [] as Array<{ day: string }>,
  totals: { users: 33, draws: 394, reviews: 28 },
  aiRows: [] as Array<{ day: string; model: string; calls: number; input: number; output: number }>,
  coinRows: [] as Array<{ kind: string; delta: number; created_at: string }>,
  funnelRows: [] as Array<{ src: string; event: string; n: number }>,
  visitorRows: { firstDays: [] as Array<{ vid: string; first_day: string }>, visits: [] as Array<{ vid: string; day: string }> },
  chatStats: [] as Array<{ day: string; kind: string; n: number }>,
  chatUsers: 0,
};

describe("buildOverview", () => {
  it("빈 데이터에서도 터지지 않고 '특이사항 없음'을 준다", () => {
    const o = buildOverview(base);
    expect(o.kpi.newVisitors).toEqual({ today: 0, yesterday: 0 });
    expect(o.alerts[0].level).toBe("good");
    expect(o.funnel.map((f) => f.n)).toEqual([0, 0, 0, 0]);
  });

  it("오늘과 어제를 나눠 센다", () => {
    const o = buildOverview({
      ...base,
      daily: [{ day: "2026-11-30", visitors: 5, fresh: 2 }, { day: "2026-12-01", visitors: 6, fresh: 3 }],
      draws: [{ day: "2026-11-30" }, { day: "2026-12-01" }, { day: "2026-12-01" }],
      signups: [{ created_at: "2026-12-01T01:00:00+09:00" }],
      chatStats: [{ day: "2026-12-01", kind: "q", n: 4 }, { day: "2026-11-30", kind: "q", n: 1 }],
    });
    expect(o.kpi.newVisitors).toEqual({ today: 3, yesterday: 2 });
    expect(o.kpi.draws).toEqual({ today: 2, yesterday: 1 });
    expect(o.kpi.signups).toEqual({ today: 1, yesterday: 0 });
    expect(o.kpi.chatQuestions).toEqual({ today: 4, yesterday: 1 });
  });

  it("프리미엄 시작·되돌림·완료와 조약돌 흐름을 센다", () => {
    const o = buildOverview({
      ...base,
      coinRows: [
        { kind: "spend", delta: -19, created_at: "2026-12-01T01:00:00+09:00" },
        { kind: "spend", delta: -19, created_at: "2026-11-30T01:00:00+09:00" },
        { kind: "refund", delta: 19, created_at: "2026-11-30T01:01:00+09:00" },
        { kind: "spend", delta: -1, created_at: "2026-11-30T02:00:00+09:00" },
        { kind: "demo_buy", delta: 22, created_at: "2026-11-29T02:00:00+09:00" },
        { kind: "chat_buy", delta: -1, created_at: "2026-11-29T03:00:00+09:00" },
      ],
    });
    expect(o.premium).toMatchObject({ starts: 2, refunds: 1, done: 1, demoBuyCoins: 22, todayStarts: 1 });
    expect(o.chat.coinBuys).toBe(1);
    expect(o.premium.coinsUsed).toBe(19 + 19 + 1 + 1);
    expect(o.premium.coinsGranted).toBe(22);
  });

  it("재방문(다음 날·7일 안)을 센다", () => {
    const o = buildOverview({
      ...base,
      visitorRows: {
        firstDays: [{ vid: "a", first_day: "2026-11-20" }, { vid: "b", first_day: "2026-11-20" }, { vid: "c", first_day: "2026-11-30" }],
        visits: [
          { vid: "a", day: "2026-11-20" }, { vid: "a", day: "2026-11-21" },
          { vid: "b", day: "2026-11-20" }, { vid: "b", day: "2026-11-25" },
          { vid: "c", day: "2026-11-30" },
        ],
      },
    });
    expect(o.retention.d1).toEqual({ base: 3, n: 1 }); // a 만 다음 날
    expect(o.retention.d7).toEqual({ base: 2, n: 2 }); // c 는 아직 7일이 안 지나 제외
    expect(o.retention.returning).toBe(2);
    expect(o.retention.periodVisitors).toBe(3);
  });

  it("AI 비용이 기준을 넘거나 프리미엄이 자주 실패하면 경고한다", () => {
    const o = buildOverview({
      ...base,
      budgetKrw: 100,
      aiRows: [{ day: "2026-12-01", model: "gemini-3.5-flash-lite", calls: 50, input: 5_000_000, output: 2_000_000 }],
      coinRows: [
        ...[1, 2, 3].map((k) => ({ kind: "spend", delta: -19, created_at: `2026-11-2${k}T01:00:00+09:00` })),
        { kind: "refund", delta: 19, created_at: "2026-11-21T01:01:00+09:00" },
        { kind: "refund", delta: 19, created_at: "2026-11-22T01:01:00+09:00" },
      ],
      chatStats: [{ day: "2026-12-01", kind: "risk", n: 1 }, { day: "2026-12-01", kind: "q", n: 9 }],
    });
    const titles = o.alerts.map((a) => a.title).join("|");
    expect(titles).toMatch(/프리미엄이 많이 실패/);
    expect(titles).toMatch(/위기 표현/);
    expect(o.alerts.every((a) => a.level !== "good")).toBe(true);
  });

  it("14일 흐름과 최근 7일 대 직전 7일 비교를 준다", () => {
    const o = buildOverview({
      ...base,
      draws: [{ day: "2026-12-01" }, { day: "2026-11-30" }, { day: "2026-11-28" }, { day: "2026-11-20" }],
    });
    expect(o.trend.draws.series).toHaveLength(14);
    expect(o.trend.draws.series.at(-1)).toEqual({ day: "2026-12-01", v: 1 });
    expect(o.trend.draws.week).toEqual({ today: 3, yesterday: 1 });
  });

  it("이상 신호는 급한 순서로 정렬한다", () => {
    const o = buildOverview({
      ...base,
      chatStats: [{ day: "2026-12-01", kind: "q", n: 10 }, { day: "2026-12-01", kind: "risk", n: 1 }],
      coinRows: [
        { kind: "spend", delta: -19, created_at: "2026-12-01T01:00:00+09:00" },
        { kind: "spend", delta: -19, created_at: "2026-12-01T01:10:00+09:00" },
        { kind: "spend", delta: -19, created_at: "2026-12-01T01:20:00+09:00" },
        { kind: "refund", delta: 19, created_at: "2026-12-01T01:21:00+09:00" },
        { kind: "refund", delta: 19, created_at: "2026-12-01T01:22:00+09:00" },
      ],
    });
    expect(o.alerts.map((a) => a.level)).toEqual(["bad", "warn"]);
  });

  it("유입 경로를 SNS 채널로 묶고, 유입 없는 SNS도 0으로 남긴다", () => {
    const o = buildOverview({
      ...base,
      funnelRows: [
        { src: "utm:insta_profile", event: "visit", n: 8 },
        { src: "utm:insta_profile", event: "draw_done", n: 2 },
        { src: "web:l.instagram.com", event: "visit", n: 4 },
        { src: "utm:yt_channel", event: "visit", n: 3 },
        { src: "web:blog.example.com", event: "visit", n: 1 },
        { src: "direct", event: "visit", n: 20 },
      ],
    });
    const by = Object.fromEntries(o.channels.map((c) => [c.id, c]));
    expect(by.instagram).toMatchObject({ visit: 12, drawDone: 2 });
    expect(by.youtube.visit).toBe(3);
    expect(by.threads.visit).toBe(0);
    expect(by.other.visit).toBe(1);
    expect(o.channels[0].id).toBe("direct");
  });
});
