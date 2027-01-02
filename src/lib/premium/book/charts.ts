import type { SajuResult } from "ssaju";
import { groupOf, type Group } from "../topic";
import type { BookChart, BookChartPoint } from "../types";

/*
 * 나이(대운)별 기운 흐름 그래프. 10년 단위 대운의 천간·지지 십성으로 "그 시기에 이 기운이 얼마나 힘을 받는지"를 0~100 상대 지수로 보여 줘요.
 * 실제 금액이나 일이 일어날 확률이 아니라, 흐름의 높낮이를 눈으로 보기 위한 참고용 그림이에요.
 */

export type ChartKind = "money" | "love" | "career";

type Weights = Partial<Record<Group, number>>;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** 대운 한 칸의 점수: 천간 십성은 100%, 지지 십성은 80% 반영해요. */
function score(base: number, w: Weights, stemGod: string | undefined, branchGod: string | undefined): number {
  const s = groupOf(stemGod);
  const b = groupOf(branchGod);
  const v = base + (s ? (w[s] ?? 0) : 0) + (b ? (w[b] ?? 0) * 0.8 : 0);
  return Math.round(clamp(v, 8, 95));
}

function weightsFor(kind: ChartKind, female: boolean): { w: Weights; focus: Group } {
  if (kind === "money") return { w: { 재성: 26, 식상: 9, 관성: 3, 인성: -3, 비겁: -9 }, focus: "재성" };
  if (kind === "career") return { w: { 관성: 24, 식상: 10, 인성: 10, 재성: 3, 비겁: -4 }, focus: "관성" };
  // 연애·결혼: 여성은 관성, 남성은 재성이 인연의 별이에요.
  return female
    ? { w: { 관성: 26, 재성: 4, 식상: -4, 인성: 2, 비겁: -2 }, focus: "관성" }
    : { w: { 재성: 26, 식상: 5, 관성: 2, 인성: 0, 비겁: -8 }, focus: "재성" };
}

/** 점수 기준 한 줄: 만점과 산정 근거 */
export const SCORE_NOTE = " 지수는 0~100점이고 100점이 만점이야. 그 10년 대운의 천간·지지 십성이 이 기운과 얼마나 맞는지에, 원국 바탕 점수를 더해 계산해.";

const ASSET_CAPTION = "10년 단위 대운마다 재물 기운이 얼마나 힘을 받는지를 바탕으로, 20세부터 80세까지 쌓여 가는 자산을 가상으로 그려 본 재미 시나리오야. 점 하나는 그 구간이 끝날 때까지 쌓인 값이고, ‘지금’ 점도 오늘의 값이 아니라 지금 대운이 끝나는 나이까지의 값이야. 구간별 ‘늘어나는 금액’은 이 곡선의 앞뒤 점 차이와 같은 계산이야. 금액은 사주 흐름의 높낮이를 비율로 바꾼 참고 값이고, 실제 수입·재산이나 투자 결과를 예측하는 것이 아니야.";

const TEXT: Record<ChartKind, { title: string; caption: string; peak1: string; peak2: string; now: string }> = {
  money: {
    title: "나이별 재물 기운 흐름",
    caption: "10년 단위 대운마다 재물 기운이 얼마나 힘을 받는지 보여 주는 상대 지수야. 실제 금액이 아니라 흐름의 높낮이를 읽는 참고용 그림이야.",
    peak1: "재물 기운이 가장 힘을 받는 시기",
    peak2: "그다음으로 힘이 실리는 시기",
    now: "지금 시기",
  },
  love: {
    title: "나이별 인연 기운 흐름",
    caption: "10년 단위 대운마다 인연(만남·결혼)의 기운이 얼마나 짙어지는지 보여 주는 상대 지수야. 인연 이야기가 가까워지기 쉬운 때를 가늠하는 참고용 그래프야.",
    peak1: "인연의 기운이 가장 짙은 시기",
    peak2: "그다음으로 인연이 짙은 시기",
    now: "지금 시기",
  },
  career: {
    title: "나이별 일 기운 흐름",
    caption: "10년 단위 대운마다 일·성취의 기운이 얼마나 힘을 받는지 보여 주는 상대 지수야. 성공을 장담하는 숫자가 아니라, 힘을 쏟기 좋은 때를 가늠하는 참고용 그림이야.",
    peak1: "일의 기운이 가장 힘을 받는 시기",
    peak2: "그다음으로 힘이 실리는 시기",
    now: "지금 시기",
  },
};

/** 만원 단위를 "5,000만원", "3.2억", "12억"처럼 읽기 쉽게 */
export function formatWon(man: number): string {
  if (man < 10_000) return `${(Math.round(man / 100) * 100).toLocaleString("ko-KR")}만원`;
  const e = man / 10_000;
  return `${e < 10 ? e.toFixed(1).replace(/\.0$/, "") : Math.round(e)}억`;
}

/** 세로축 눈금을 고르게: 최댓값을 1·2·2.5·5 × 10^n 같은 "깔끔한" 수로 올리고 같은 간격으로 눈금을 만들어요. (단위: 만원) */
export function niceScale(maxMan: number, steps = 4): { max: number; ticks: number[] } {
  const m = Math.max(1, maxMan);
  const raw = m / steps;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const unit = ([1, 2, 2.5, 5, 10].map((k) => k * mag).find((u) => u >= raw) ?? 10 * mag);
  const max = unit * steps;
  return { max, ticks: Array.from({ length: steps + 1 }, (_, i) => unit * i) };
}

const ASSET_FROM = 20;
const ASSET_TO = 80;

/**
 * 재물 흐름을 "가상 누적 자산"으로 바꿔 보여 줘요. 재미로 보는 시나리오예요.
 * 20세부터 80세까지, 대운마다 기운 지수가 높을수록 더 많이 쌓인다고 보고, 전체 규모는 평균 지수로 정해요(약 3억~25억).
 */
function applyAssets(points: BookChartPoint[]): void {
  const w = points.map((p) => {
    const years = Math.max(0, Math.min(p.endAge, ASSET_TO) - Math.max(p.age, ASSET_FROM) + 1);
    return years * Math.pow(p.value / 50, 1.5);
  });
  const total = w.reduce((a, b) => a + b, 0);
  if (total <= 0) return;
  const avg = points.reduce((a, p) => a + p.value, 0) / points.length;
  const scale = clamp(40_000 + ((avg - 40) / 55) * 210_000, 30_000, 250_000);
  let cum = 0;
  points.forEach((p, i) => {
    cum += w[i];
    p.amount = Math.round(((cum / total) * scale) / 100) * 100;
  });
}

export function buildLifeChart(r: SajuResult, kind: ChartKind): BookChart | null {
  const list = r.daeun.list;
  if (!list || list.length < 3) return null;
  const female = r.input.gender === "여";
  const { w, focus } = weightsFor(kind, female);
  // 원국에 그 기운이 이미 있으면 바탕이 조금 높아져요.
  const natal = [r.tenGods.year.stem, r.tenGods.year.branch, r.tenGods.month.stem, r.tenGods.month.branch, r.tenGods.day.branch].filter((g) => groupOf(g) === focus).length;
  const base = 40 + Math.min(natal, 3) * 3;
  const cur = r.daeun.current;
  const points: BookChartPoint[] = list.map((d) => ({
    age: d.startAge,
    endAge: d.endAge,
    ganzhi: d.ganzhi,
    value: score(base, w, d.stemTenGod, d.branchTenGod),
    ...(cur !== null && d.startAge === cur.startAge ? { current: true } : {}),
  }));
  const t = TEXT[kind];
  const asset = kind === "money";
  // 재물 그래프는 금액(곡선)과 구간 증가액을 같은 계산(applyAssets)에서 한 번에 만들어요. 순위를 고르기 전에 먼저 계산해야 해요.
  if (asset) {
    applyAssets(points);
    // 곡선은 자산을 쌓기 시작하는 20세부터 80세까지만 그려요. (본문의 "20세부터"와 같은 기준. 그 밖의 칸은 금액이 늘지 않아 평평한 구간만 만들어요)
    const kept = points.filter((p) => p.endAge >= ASSET_FROM && p.age <= ASSET_TO);
    if (kept.length >= 2) {
      points.length = 0;
      for (const p of kept) points.push({ ...p, age: Math.max(p.age, ASSET_FROM), endAge: Math.min(p.endAge, ASSET_TO) });
    }
  }
  const hasAsset = asset && points.some((p) => (p.amount ?? 0) > 0);
  const gain = (i: number) => (points[i].amount ?? 0) - (i > 0 ? (points[i - 1].amount ?? 0) : 0);
  // 자산 그래프에서는 20~80세 밖이라 금액이 늘지 않는 칸(증가액 0원)은 "좋은 시기" 후보에서 빼요.
  const eligible = (i: number) => !hasAsset || gain(i) > 0;
  // 가장 높은 두 시기(값이 같으면 앞쪽)
  const ranked = points.map((p, i) => ({ p, i })).filter((x) => eligible(x.i)).sort((a, b) => b.p.value - a.p.value || a.i - b.i);
  const first = ranked[0] ?? { p: points[0], i: 0 };
  const second = ranked.find((x) => x.p.value >= first.p.value - 25 && Math.abs(x.i - first.i) >= 2);
  points[first.i].peak = 1;
  if (second) points[second.i].peak = 2;
  const range = (p: BookChartPoint) => `${p.age}~${p.endAge}세 (${p.ganzhi} 대운)`;
  const peakText = (i: number) => (hasAsset ? `${range(points[i])} · 이 시기에 약 ${formatWon(gain(i))} 늘어` : range(points[i]));
  const callouts = [{ label: t.peak1, text: peakText(first.i) }];
  if (second) {
    // 순위는 기운 지수 기준이라, 증가액은 기간 길이 때문에 순서가 바뀔 수 있어요. 그럴 땐 이유를 적어 줘요.
    const why = hasAsset && gain(second.i) > gain(first.i) ? " (기운 지수는 앞 시기가 더 높지만, 이 시기는 기간이 길어 늘어난 금액은 더 커)" : "";
    callouts.push({ label: t.peak2, text: peakText(second.i) + why });
  }
  const curP = points.find((p) => p.current);
  if (curP) callouts.push({ label: t.now, text: hasAsset ? `${range(curP)} · 이 구간이 끝나는 ${curP.endAge}세까지 쌓이는 값이 약 ${formatWon(curP.amount ?? 0)}(오늘의 자산이 아니야)` : `${range(curP)} · 지수 ${curP.value}` });
  const lastP = points[points.length - 1];
  if (hasAsset && lastP.endAge >= ASSET_TO) {
    const at80 = points.find((p) => p.endAge >= ASSET_TO) ?? lastP;
    callouts.push({ label: "80세 무렵", text: `약 ${formatWon(at80.amount ?? 0)}` });
  }
  return { mode: hasAsset ? "asset" : "index", ...(kind === "love" ? { tone: "love" as const } : {}), title: hasAsset ? "나이별 재물 흐름과 예상 자산" : t.title, caption: (hasAsset ? ASSET_CAPTION : t.caption) + SCORE_NOTE, points, callouts };
}

/**
 * 예전에 1년 간격(fine)으로 저장된 연애운 그래프를 10년 단위 점으로 다시 묶어요(보관함에 남아 있는 옛 풀이용).
 * 값은 묶음 평균, 별(★☆)은 묶은 점 기준으로 다시 정해요. fine 점이 없으면 그대로 돌려줘요.
 */
const FINE_FROM = 10;
export function flattenFineChart(chart: BookChart): BookChart {
  if (!chart.points.some((p) => p.fine)) return chart;
  const out: BookChartPoint[] = [];
  const buckets = new Map<number, BookChartPoint[]>();
  const flush = (list: BookChartPoint[]) => {
    const first = list[0];
    const last = list[list.length - 1];
    const open = list.filter((p) => !p.locked);
    if (open.length === 0) {
      out.push({ age: first.age, endAge: last.age, ganzhi: "●●", value: 0, amount: 0, locked: true });
      return;
    }
    const value = Math.round(open.reduce((a, p) => a + p.value, 0) / open.length);
    out.push({ age: first.age, endAge: last.age, ganzhi: first.ganzhi, value, ...(list.some((p) => p.current) ? { current: true } : {}) });
  };
  for (const p of chart.points) {
    if (!p.fine) {
      out.push({ ...p, peak: undefined });
      continue;
    }
    const key = Math.min(Math.floor(p.age / 10), 3);
    const list = buckets.get(key) ?? [];
    list.push(p);
    buckets.set(key, list);
  }
  const head = out.filter((p) => p.age < FINE_FROM);
  const tail = out.filter((p) => p.age >= FINE_FROM);
  out.length = 0;
  out.push(...head);
  for (const key of [...buckets.keys()].sort((a, b) => a - b)) flush(buckets.get(key) ?? []);
  out.push(...tail);
  const points = out.map((p) => ({ ...p }));
  points.forEach((p) => delete p.peak);
  const ranked = points.map((p, i) => ({ p, i })).filter((q) => !q.p.locked).sort((a, b) => b.p.value - a.p.value || a.i - b.i);
  if (ranked.length > 0) {
    const first = ranked[0];
    const second = ranked.find((q) => q.p.value >= first.p.value - 25 && Math.abs(q.i - first.i) >= 2);
    points[first.i].peak = 1;
    if (second) points[second.i].peak = 2;
    const range = (p: BookChartPoint) => `${p.age}~${p.endAge}세 (${p.ganzhi} 대운)`;
    const keep = chart.callouts.filter((c) => c.label.includes("지금") || c.label.includes("평생"));
    const callouts = [{ label: TEXT.love.peak1, text: range(first.p) }, ...(second ? [{ label: TEXT.love.peak2, text: range(second.p) }] : []), ...keep];
    return { ...chart, points, callouts, caption: TEXT.love.caption };
  }
  return { ...chart, points, caption: TEXT.love.caption };
}

/** 잠금 상태: 현재 대운 이후 칸과 풀이 문구는 가려요. */
export function lockChart(chart: BookChart): BookChart {
  const ci = chart.points.findIndex((p) => p.current);
  return {
    ...chart,
    points: chart.points.map((p, i) => (ci >= 0 && i > ci ? { age: p.age, endAge: p.endAge, ganzhi: "●●", value: 0, amount: 0, locked: true } : p)),
    callouts: chart.callouts.filter((c) => c.label === TEXT.money.now || c.label === TEXT.love.now || c.label === TEXT.career.now),
  };
}
