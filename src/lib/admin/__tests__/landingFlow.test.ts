import { describe, expect, it } from "vitest";
import { buildLandingFlow } from "../landingFlow";

const e = (day: string, vid: string, event: string) => ({ day, vid, event });

describe("랜딩 흐름표", () => {
  it("그날 랜딩에 도착한 사람 안에서만 단계를 세요", () => {
    const flow = buildLandingFlow(
      [e("2026-12-29", "a", "lp_view"), e("2026-12-29", "a", "lp_done"), e("2026-12-29", "a", "login_done"), e("2026-12-29", "b", "lp_view"), e("2026-12-29", "c", "login_done")],
      [],
      "2026-12-01",
    );
    expect(flow.rows).toEqual([{ day: "2026-12-29", steps: [2, 1, 0, 0, 1, 0], paid: 0 }]);
  });

  it("결제는 한국 날짜로 묶고 취소와 기간 밖은 빼요", () => {
    const flow = buildLandingFlow(
      [e("2026-12-28", "a", "lp_view")],
      [
        { paid_at: "2026-12-28T16:00:00Z", canceled_at: null },
        { paid_at: "2026-12-28T01:00:00Z", canceled_at: "2026-12-28T02:00:00Z" },
        { paid_at: "2026-11-01T01:00:00Z", canceled_at: null },
      ],
      "2026-12-01",
    );
    expect(flow.rows.map((r) => [r.day, r.paid])).toEqual([["2026-12-29", 1], ["2026-12-28", 0]]);
    expect(flow.total).toEqual({ steps: [1, 0, 0, 0, 0, 0], paid: 1 });
  });
});
