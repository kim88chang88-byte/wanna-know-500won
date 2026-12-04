import type { SajuResult } from "ssaju";
import { tenGodOf } from "@/lib/ai/dailyFacts";
import { BRANCHES, STEMS } from "@/lib/saju/constants";
import { groupOf, type Group } from "../topic";
import { mainStemOf } from "./insight";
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

const ASSET_CAPTION = "10년 단위 대운마다 재물 기운이 얼마나 힘을 받는지를 바탕으로, 20세부터 쌓여 가는 자산을 가상으로 그려 본 재미 시나리오야. 금액은 사주 흐름의 높낮이를 비율로 바꾼 참고 값이고, 실제 수입·재산이나 투자 결과를 예측하는 것이 아니야.";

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

/** 연애운 그래프에서 1년 간격으로 자세히 보는 나이 범위 */
export const LOVE_FINE_FROM = 10;
export const LOVE_FINE_TO = 40;
const LOVE_COARSE: Array<[number, number]> = [[1, LOVE_FINE_FROM - 1], [LOVE_FINE_TO + 1, 60], [61, 80], [81, 100]];
const LOVE_CAPTION = "10~40세는 점 하나가 1년이고, 그 밖의 나이는 10~20년 흐름만 보여 줘. 그해에 인연 이야기가 가까워지기 쉬운 정도를 가늠하는 참고용 그래프라서, 그해에 만남이나 결혼이 꼭 생긴다는 뜻은 아니야.";

/** 해(서기)의 세운 간지 (한글). 입춘 경계는 따지지 않고 해 단위로 봐요. */
export function yearGanzhi(year: number): { hanja: string; hangul: string; stem: string; branch: string } {
  const si = (((year - 4) % 10) + 10) % 10;
  const bi = (((year - 4) % 12) + 12) % 12;
  return { hanja: STEMS[si].hanja + BRANCHES[bi].hanja, hangul: STEMS[si].hangul + BRANCHES[bi].hangul, stem: STEMS[si].hanja, branch: BRANCHES[bi].hanja };
}

/**
 * 연애운 그래프: 10~40세는 1년 간격(세운 반영), 나머지 나이는 대운 흐름을 묶어서 큰 그림만 보여 줘요.
 * 1년 점수 = 그 시기 대운 점수 65% + 그해 세운이 인연의 별과 만나는 정도 35%.
 */
function buildLoveFocus(r: SajuResult, w: Weights, base: number, daeun: BookChartPoint[]): BookChart | null {
  const by = r.input.year;
  if (!by || !r.dayStem) return null;
  const ageNow = r.currentYear - by + 1;
  const coverOf = (age: number) => daeun.find((d) => age >= d.age && age <= d.endAge) ?? (age < daeun[0].age ? daeun[0] : daeun[daeun.length - 1]);
  const points: BookChartPoint[] = [];
  const coarse = (from: number, to: number): BookChartPoint | null => {
    let sum = 0;
    let years = 0;
    let top: { d: BookChartPoint; n: number } | null = null;
    for (const d of daeun) {
      const n = Math.min(to, d.endAge) - Math.max(from, d.age) + 1;
      if (n <= 0) continue;
      sum += d.value * n;
      years += n;
      if (!top || n > top.n) top = { d, n };
    }
    if (!top || years <= 0) return null;
    return { age: from, endAge: to, ganzhi: top.d.ganzhi, value: Math.round(sum / years), ...(ageNow >= from && ageNow <= to ? { current: true } : {}) };
  };
  const head = coarse(LOVE_COARSE[0][0], LOVE_COARSE[0][1]);
  if (head) points.push(head);
  for (let age = LOVE_FINE_FROM; age <= LOVE_FINE_TO; age++) {
    const yg = yearGanzhi(by + age - 1);
    const ys = score(base, w, tenGodOf(r.dayStem, yg.stem), tenGodOf(r.dayStem, mainStemOf(yg.branch)));
    const dv = coverOf(age).value;
    points.push({ age, endAge: age, ganzhi: yg.hangul, value: Math.round(clamp(dv * 0.65 + ys * 0.35, 8, 95)), fine: true, ...(age === ageNow ? { current: true } : {}) });
  }
  for (const [a, b] of LOVE_COARSE.slice(1)) {
    const c = coarse(a, b);
    if (c) points.push(c);
  }
  // 10~40세 안에서 가장 짙은 두 해(값이 같으면 앞쪽). 두 번째는 3년 넘게 떨어진 해만.
  const fine = points.map((p, i) => ({ p, i })).filter((q) => q.p.fine);
  const ranked = [...fine].sort((a, b) => b.p.value - a.p.value || a.i - b.i);
  const first = ranked[0];
  const second = ranked.find((q) => q.p.value >= first.p.value - 25 && Math.abs(q.p.age - first.p.age) >= 3);
  points[first.i].peak = 1;
  if (second) points[second.i].peak = 2;
  const t = TEXT.love;
  const yr = (p: BookChartPoint) => `${p.age}세 (${p.ganzhi} 세운)`;
  const callouts = [{ label: "10~40세 중 인연의 기운이 가장 짙은 해", text: yr(first.p) }];
  if (second) callouts.push({ label: "그다음으로 인연이 짙은 해", text: yr(second.p) });
  const curP = points.find((p) => p.current);
  if (curP) callouts.push({ label: t.now, text: curP.fine ? `${curP.age}세 · 지수 ${curP.value}` : `${curP.age}~${curP.endAge}세 · 지수 ${curP.value}` });
  const life = [...daeun].sort((a, b) => b.value - a.value || a.age - b.age)[0];
  callouts.push({ label: "평생으로 보면 가장 짙은 시기", text: `${life.age}~${life.endAge}세 (${life.ganzhi} 대운)` });
  return { mode: "index", tone: "love", title: t.title, caption: LOVE_CAPTION, points, callouts };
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
  if (kind === "love") {
    const focused = buildLoveFocus(r, w, base, points);
    if (focused) return focused;
  }
  // 가장 높은 두 시기(값이 같으면 앞쪽)
  const ranked = points.map((p, i) => ({ p, i })).sort((a, b) => b.p.value - a.p.value || a.i - b.i);
  const first = ranked[0];
  const second = ranked.find((x) => x.p.value >= first.p.value - 25 && Math.abs(x.i - first.i) >= 2);
  points[first.i].peak = 1;
  if (second) points[second.i].peak = 2;
  const t = TEXT[kind];
  const asset = kind === "money";
  if (asset) applyAssets(points);
  const hasAsset = asset && points.some((p) => (p.amount ?? 0) > 0);
  const range = (p: BookChartPoint) => `${p.age}~${p.endAge}세 (${p.ganzhi} 대운)`;
  const gain = (i: number) => (points[i].amount ?? 0) - (i > 0 ? (points[i - 1].amount ?? 0) : 0);
  const peakText = (i: number) => (hasAsset ? `${range(points[i])} · 이 시기에 약 ${formatWon(gain(i))} 늘어` : range(points[i]));
  const callouts = [{ label: t.peak1, text: peakText(first.i) }];
  if (second) callouts.push({ label: t.peak2, text: peakText(second.i) });
  const curP = points.find((p) => p.current);
  if (curP) callouts.push({ label: t.now, text: hasAsset ? `${range(curP)} · 이 시기가 끝날 때 약 ${formatWon(curP.amount ?? 0)}` : `${range(curP)} · 지수 ${curP.value}` });
  const lastP = points[points.length - 1];
  if (hasAsset && lastP.endAge >= ASSET_TO) {
    const at80 = points.find((p) => p.endAge >= ASSET_TO) ?? lastP;
    callouts.push({ label: "80세 무렵", text: `약 ${formatWon(at80.amount ?? 0)}` });
  }
  return { mode: hasAsset ? "asset" : "index", ...(kind === "love" ? { tone: "love" as const } : {}), title: hasAsset ? "나이별 재물 흐름과 예상 자산" : t.title, caption: hasAsset ? ASSET_CAPTION : t.caption, points, callouts };
}

/** 잠금 상태: 현재 대운 이후 칸과 풀이 문구는 가려요. */
export function lockChart(chart: BookChart): BookChart {
  const ci = chart.points.findIndex((p) => p.current);
  return {
    ...chart,
    points: chart.points.map((p, i) => (ci >= 0 && i > ci ? { age: p.age, endAge: p.endAge, ganzhi: "●●", value: 0, amount: 0, locked: true, ...(p.fine ? { fine: true } : {}) } : p)),
    callouts: chart.callouts.filter((c) => c.label === TEXT.money.now || c.label === TEXT.love.now || c.label === TEXT.career.now),
  };
}
