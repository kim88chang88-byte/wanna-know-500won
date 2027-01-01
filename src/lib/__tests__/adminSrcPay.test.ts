import { describe, expect, it } from "vitest";
import { channelOf } from "@/lib/admin/channels";
import { payBySrc, UNKNOWN_SRC } from "@/lib/admin/paySrc";
import { createDb } from "@/lib/db/supabase";
import { isSrcLabel, sourceLabel } from "@/lib/visitTrack";

describe("SNS 링크 이름표가 경로로 그대로 잡혀요", () => {
  const tags = ["tiktok_ep12", "youtube_ep12", "kakao_ep12", "blog_ep12", "ig_story_monkey_0101", "ig_story_dog_0101"];
  it("utm_source 이름표가 utm:이름 으로 기록돼요", () => {
    for (const t of tags) expect(sourceLabel({ utm: t })).toBe(`utm:${t}`);
  });
  it("대문자·특수문자는 정리하고 30자까지만 써요", () => {
    expect(sourceLabel({ utm: "TikTok_EP12" })).toBe("utm:tiktok_ep12");
    expect(sourceLabel({ utm: "a".repeat(40) })).toBe(`utm:${"a".repeat(30)}`);
  });
  it("채널(SNS)로도 알맞게 묶여요", () => {
    expect(channelOf("utm:tiktok_ep12")).toBe("tiktok");
    expect(channelOf("utm:youtube_ep12")).toBe("youtube");
    expect(channelOf("utm:kakao_ep12")).toBe("kakao");
    expect(channelOf("utm:blog_ep12")).toBe("naver");
    expect(channelOf("utm:ig_story_monkey_0101")).toBe("instagram");
  });
  it("경로 이름표 검사: 기록이 만드는 모양만 통과해요", () => {
    for (const ok of ["direct", "friend", "utm:tiktok_ep12", "web:instagram.com"]) expect(isSrcLabel(ok)).toBe(true);
    for (const bad of ["", "utm:", "utm:A B", "<script>", "utm:" + "a".repeat(31), null, undefined, 3]) expect(isSrcLabel(bad)).toBe(false);
  });
});

describe("경로별 결제 집계", () => {
  const rows = [
    { order_id: "a", amount: 9000, canceled_at: null, src: "utm:ig_story_monkey_0101" },
    { order_id: "b", amount: 1000, canceled_at: null, src: "utm:ig_story_monkey_0101" },
    { order_id: "c", amount: 500, canceled_at: "2027-01-01T00:00:00Z", src: "utm:ig_story_monkey_0101" },
    { order_id: "d", amount: 3000, canceled_at: null, src: null },
    { order_id: "e", amount: 9000, canceled_at: null, src: "utm:tiktok_ep12" },
  ];
  it("경로별 건수·금액을 더하고 취소는 따로 세요", () => {
    const by = new Map(payBySrc(rows).map((r) => [r.src, r] as const));
    expect(by.get("utm:ig_story_monkey_0101")).toEqual({ src: "utm:ig_story_monkey_0101", orders: 2, amount: 10000, canceled: 1 });
    expect(by.get("utm:tiktok_ep12")?.amount).toBe(9000);
  });
  it("경로를 모르는 결제는 '(경로 모름)'으로 묶고, 금액 큰 순으로 정렬해요", () => {
    const out = payBySrc(rows);
    expect(out.find((r) => r.src === UNKNOWN_SRC)).toEqual({ src: UNKNOWN_SRC, orders: 1, amount: 3000, canceled: 0 });
    expect(out.map((r) => r.amount)).toEqual([10000, 9000, 3000]);
  });
  it("결제가 없으면 빈 목록", () => {
    expect(payBySrc([])).toEqual([]);
  });
});

describe("DB 계층: 주문에 경로 적기", () => {
  const cfg = { url: "https://x.supabase.co", serviceKey: "SERVICE" };
  it("같은 주문은 한 번만 적고 경로 이름표만 보내요", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const db = createDb(cfg, async (url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 201 });
    });
    await db.recordPaymentSource("pack7_abc", "utm:tiktok_ep12");
    expect(calls[0].url).toContain("pay_src?on_conflict=order_id");
    expect((calls[0].init?.headers as Record<string, string>).Prefer).toContain("ignore-duplicates");
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ order_id: "pack7_abc", src: "utm:tiktok_ep12" });
  });
  it("pay_src 표가 없어도 결제 목록은 읽혀요(경로만 모름)", async () => {
    const db = createDb(cfg, async (url) => {
      if (url.includes("pay_src")) return new Response("{}", { status: 404 });
      return new Response(JSON.stringify([{ order_id: "o1", amount: 9000, paid_at: "2027-01-01T01:00:00Z", canceled_at: null }]), { status: 200 });
    });
    const rows = await db.listPaymentsWithSource("2027-01-01T00:00:00+09:00");
    expect(rows).toEqual([{ order_id: "o1", amount: 9000, paid_at: "2027-01-01T01:00:00Z", canceled_at: null, src: null }]);
  });
  it("경로 이름표를 주문에 붙여서 돌려줘요", async () => {
    const db = createDb(cfg, async (url) => {
      if (url.includes("pay_src")) return new Response(JSON.stringify([{ order_id: "o1", src: "utm:kakao_ep12" }]), { status: 200 });
      return new Response(JSON.stringify([{ order_id: "o1", amount: 9000, paid_at: "2027-01-01T01:00:00Z", canceled_at: null }]), { status: 200 });
    });
    expect((await db.listPaymentsWithSource("2027-01-01T00:00:00+09:00"))[0].src).toBe("utm:kakao_ep12");
  });
});
