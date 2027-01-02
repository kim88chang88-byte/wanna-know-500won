import { describe, expect, it } from "vitest";
import { buildCoreFacts } from "../coreFacts";
import { interpretDetail, parseDetail } from "../detail";
import { polishDetail } from "../detailPolish";
import { buildMonthlyFlow, MONTH_FOCUS, monthlyFlowPrompt } from "../monthlyFlow";
import { calculateSaju } from "@/lib/saju/calculate";
import type { ReadingTopic } from "../reading";

const chartOf = (y: number, m: number, d: number, g: "male" | "female" = "male") => calculateSaju({ year: y, month: m, day: d, hour: 14, minute: 0, gender: g, calendar: "solar" });
const seoul = (iso: string) => new Date(`${iso}+09:00`);
const A = chartOf(1995, 5, 17);
const B = chartOf(1995, 9, 3);

describe("월별 흐름 계산", () => {
  it("올해 1~12월의 월주를 절기 기준으로 계산한다 (1월은 지난해 병오년의 丑월이라 辛丑)", () => {
    const f = buildMonthlyFlow(A, "success", "male", seoul("2027-01-02T21:00:00"))!;
    expect(f.year).toBe(2027);
    expect(f.yearGanzhi).toBe("丁未");
    expect(f.rows.map((r) => r.ganzhi)).toEqual(["辛丑", "壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子"]);
  });

  it("같은 해에 태어나도 생일(일간·원국)이 다르면 좋은 달·조심할 달이 달라진다", () => {
    const a = buildMonthlyFlow(A, "success", "male", seoul("2027-01-02T21:00:00"))!;
    const b = buildMonthlyFlow(B, "success", "male", seoul("2027-01-02T21:00:00"))!;
    expect(JSON.stringify([a.good, a.care])).not.toBe(JSON.stringify([b.good, b.care]));
  });

  it("주제가 다르면 같은 사람도 점수 기준과 초점이 달라진다", () => {
    const s = buildMonthlyFlow(A, "success", "male", seoul("2027-02-10T10:00:00"))!;
    const m = buildMonthlyFlow(A, "money", "male", seoul("2027-02-10T10:00:00"))!;
    expect(s.rows.map((r) => r.score)).not.toEqual(m.rows.map((r) => r.score));
    expect(monthlyFlowPrompt(s, "success")).toContain(MONTH_FOCUS.success);
    expect(monthlyFlowPrompt(m, "money")).toContain(MONTH_FOCUS.money);
    expect(new Set(Object.values(MONTH_FOCUS)).size).toBe(Object.keys(MONTH_FOCUS).length);
  });

  it("좋은 달·조심할 달·전환점은 서로 다른 달이고 이번 달은 따로 다룬다", () => {
    for (const topic of ["general", "success", "money", "love", "marriage", "health"] as ReadingTopic[]) {
      const f = buildMonthlyFlow(A, topic, "male", seoul("2027-04-20T10:00:00"))!;
      const picks = [...f.good, ...f.care, ...(f.turn ? [f.turn.month] : [])];
      expect(new Set(picks).size).toBe(picks.length);
      expect(picks).not.toContain(4);
      expect(f.good.length).toBeGreaterThanOrEqual(1);
      expect(f.care.length).toBe(1);
      expect(f.thisMonth?.month).toBe(4);
      expect(f.good.concat(f.care).every((m) => m > 4)).toBe(true); // 아직 안 온 달 먼저
    }
  });

  it("이번 달: 1월 초에는 절기 전이라 지난달(庚子) 기운이 남아 있다고 알려 준다", () => {
    const f = buildMonthlyFlow(A, "success", "male", seoul("2027-01-02T21:00:00"))!;
    expect(f.thisMonth?.month).toBe(1);
    expect(f.thisMonth?.row.ganzhi).toBe("辛丑");
    expect(f.thisMonth?.early?.ganzhi).toBe("庚子");
    expect(f.thisMonth?.early?.untilDay).toBeGreaterThanOrEqual(4);
    expect(f.thisMonth?.early?.untilDay).toBeLessThanOrEqual(6);
    const p = monthlyFlowPrompt(f, "success");
    expect(p).toContain("지난달 기운");
    expect(p).toContain("경자(庚子)");
    // 1월 중순이면 안내가 없다
    expect(buildMonthlyFlow(A, "success", "male", seoul("2027-01-20T10:00:00"))!.thisMonth?.early).toBeNull();
  });

  it("한국 날짜 기준: 12월 31일 23:59와 1월 1일 00:00 사이에서 올해·이번 달이 같이 바뀐다", () => {
    const before = buildMonthlyFlow(A, "success", "male", new Date("2026-12-31T14:59:00Z"))!;
    const after = buildMonthlyFlow(A, "success", "male", new Date("2026-12-31T15:00:00Z"))!;
    expect([before.year, before.thisMonth?.month]).toEqual([2026, 12]);
    expect([after.year, after.thisMonth?.month]).toEqual([2027, 1]);
    expect(before.yearGanzhi).toBe("丙午");
    expect(after.yearGanzhi).toBe("丁未");
  });

  it("신년운은 2027년 한 해 전체만 다루고 이번 달은 쓰지 않는다", () => {
    const f = buildMonthlyFlow(A, "study", "male", seoul("2027-02-15T12:00:00"))!;
    expect(f.year).toBe(2027);
    expect(f.thisMonth).toBeNull();
    expect(monthlyFlowPrompt(f, "study")).toContain("이번 달 이야기는 쓰지 마");
  });

  it("연말에 남은 달이 모자라면 지난 달로 채우되 지난 달이라고 표시한다", () => {
    const f = buildMonthlyFlow(A, "success", "male", seoul("2027-12-28T10:00:00"))!;
    const p = monthlyFlowPrompt(f, "success");
    expect(p).toContain("[이미 지난 달]");
    expect(f.rows.filter((r) => r.past).length).toBe(11);
  });

  it("AI 에게 넘기는 글: 근거 규칙과 좋은 달·조심할 달·전환점·이번 달이 모두 들어 있다", () => {
    const p = monthlyFlowPrompt(buildMonthlyFlow(A, "love", "female", seoul("2027-05-10T10:00:00"))!, "love");
    for (const w of ["[월별 근거]", "좋은 달 1", "조심할 달", "전환점이 되는 달", "이번 달:", "지어내지 마"]) expect(p).toContain(w);
    expect(p).not.toMatch(/1995|1996/); // 생년월일은 넣지 않는다
  });
});

describe("이번 달 월운 (사주핵심)", () => {
  const birth = { year: 1995, month: 5, day: 17, hour: 14, minute: 0, gender: "male" as const, calendar: "solar" as const };
  const gz = (iso: string) => buildCoreFacts(birth, seoul(iso))?.이번달월운?.간지;
  it("연초 경계에서도 月干이 어긋나지 않는다 (1월은 癸丑이 아니라 辛丑, 1월 초는 庚子)", () => {
    expect(gz("2027-01-02T12:00:00")).toBe("庚子");
    expect(gz("2027-01-08T12:00:00")).toBe("辛丑");
    expect(gz("2027-02-03T12:00:00")).toBe("辛丑");
    expect(gz("2027-02-05T12:00:00")).toBe("壬寅");
    expect(gz("2027-10-14T12:00:00")).toBe("庚戌");
  });
  it("올해월운 목록의 마지막 달은 '다음 해 1월경'으로 적는다", () => {
    const list = buildCoreFacts(birth, seoul("2027-03-10T12:00:00"), true)?.올해월운 ?? [];
    expect(list[0]).toMatch(/^2월경 /);
    expect(list[11]).toMatch(/^다음 해 1월경 /);
  });
});

describe("흐름 글 형식", () => {
  const month = (n: number, t: string) => `${n}월 · ${t} — 이 달에는 미뤄 둔 제안서를 윗사람에게 먼저 보여 주면 잘 받아들여지기 쉬워. 다만 같은 주에 약속을 몰아 잡으면 지치니까 하루에 하나만 잡아 보자.`;
  const flow = [
    "2027년은 무(戊)에게 **천천히 쌓이는 해**야. 올해 세운 정미(丁未)가 일간을 받쳐 줘서 꾸준함이 힘이 돼.",
    month(3, "귀인이 붙는 달"),
    month(6, "생각이 정리되는 달"),
    month(11, "속도 조절이 필요한 달"),
    month(12, "흐름이 올라가는 달"),
    "이번 달(1월)은 절기가 바뀌기 전이라 지난달 기운이 남아 있어. 이번 달에는 **한 가지 일만 끝내는 것**에 집중하고, 새 약속은 미뤄 두자.",
  ].join("\n\n");
  it("월별 문단이 든 긴 글(800자 넘어도)을 끊지 않고 살린다", () => {
    expect(flow.length).toBeGreaterThan(550);
    const long = flow + "\n\n" + month(8, "마무리가 잘 되는 달");
    const d = parseDetail({ story: "".padEnd(260, "오늘은 마음이 포근하게 풀리는 날이라 서두르지 않아도 괜찮아. "), elements: flow, flow: long });
    expect(d?.folds.flow).toContain("3월 · 귀인이 붙는 달 —");
    expect(d?.folds.flow).toContain("이번 달(1월)은");
    expect(d?.folds.flow?.split(/\n{2,}/).length).toBe(7);
    const p = polishDetail(d!);
    expect(p.folds.flow).toContain("11월 · 속도 조절이 필요한 달 —");
  });
  it("흐름 글만 1200자까지 허용하고 다른 글은 800자 제한을 지킨다", () => {
    const s = "문장이 이어지는 글이고 끝까지 온전해야 해서 마침표로 끝낸다. ";
    const d = parseDetail({ story: s.repeat(10), flow: s.repeat(25), self: s.repeat(25) });
    expect((d?.folds.flow ?? "").length).toBeGreaterThan(800);
    expect((d?.folds.flow ?? "").length).toBeLessThanOrEqual(1200);
    expect((d?.folds.self ?? "").length).toBeLessThanOrEqual(800);
  });
  it("월별 근거는 흐름·개선을 쓰는 호출에만 들어가고, 다른 호출에는 안 들어간다", async () => {
    const bodies: string[] = [];
    const fetchImpl = (async (_u: unknown, init?: RequestInit) => {
      bodies.push(String(init?.body ?? ""));
      return new Response("{}", { status: 400 });
    }) as typeof fetch;
    await interpretDetail(A, { topic: "success", gender: "male", apiKey: "test-key", fetchImpl, now: seoul("2027-01-02T21:00:00") }).catch(() => undefined);
    const withBlock = bodies.filter((b) => b.includes("좋은 달 1:"));
    expect(bodies.length).toBeGreaterThanOrEqual(4);
    expect(withBlock.length).toBeGreaterThanOrEqual(1);
    expect(withBlock.every((b) => b.includes("흐름(flow)"))).toBe(true);
    expect(bodies.filter((b) => b.includes("오행(elements)") && b.includes("좋은 달 1:")).length).toBe(0);
    expect(bodies.filter((b) => b.includes("칭찬(praise)") && b.includes("좋은 달 1:")).length).toBe(0);
  });
});
