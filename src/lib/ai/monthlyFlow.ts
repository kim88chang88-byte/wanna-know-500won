import { kstToday, tenGodOf, type TenGod } from "@/lib/ai/dailyFacts";
import { GOD_SCORE } from "@/lib/daily/monthly";
import { interactions, mainStemOf, type PosKey } from "@/lib/premium/book/insight";
import { calculateSaju } from "@/lib/saju/calculate";
import { BRANCHES, STEMS } from "@/lib/saju/constants";
import type { CivilDate, Gender, SajuChart } from "@/lib/saju/types";
import type { ReadingTopic } from "./reading";

/*
 * STEP 6 "올해와 이번 달의 흐름"에 넣을 월별 근거예요.
 * AI 가 월별 운세를 지어내지 않도록, 코드가 이 사람의 일간과 올해 1~12월의 월주로 달마다 점수를 계산해서
 * 좋은 달·조심할 달·전환점·이번 달을 먼저 골라 주고, AI 는 그 달에 무슨 일이 어떻게 흐르는지만 풀어 써요.
 * - 날짜는 한국(Asia/Seoul) 기준이에요. 달의 월주는 절기(입춘·경칩…)로 바뀌어서, 달 중순(15일) 월주를 그 달의 기운으로 봐요.
 *   그래서 1월은 "전년 丙午년의 丑月", 2월~12월은 올해 세운 기준의 월주예요. (연초에 月干이 한 해 어긋나던 계산을 피해요)
 * - 같은 띠라도 일간·원국의 합충이 다르면 좋은 달·조심할 달이 달라져요.
 */

export interface MonthRow {
  month: number;
  ganzhi: string;
  stemGod: TenGod;
  branchGod: TenGod;
  /** 원국과 부딪히거나 어울리는 곳 (짧게) */
  rel: string[];
  /** 용신 기운이 들어오는 달 */
  yong: boolean;
  score: number;
  /** 이미 지난 달 */
  past: boolean;
}

export interface ThisMonth {
  month: number;
  day: number;
  row: MonthRow;
  /** 올해 12개월 중 높은 쪽에서 몇 번째 (1이 가장 좋아요) */
  rank: number;
  /** 절기가 아직 안 와서 이달 초는 지난달 기운인 경우 */
  early: { untilDay: number; ganzhi: string; stemGod: TenGod; branchGod: TenGod } | null;
}

export interface MonthlyFlow {
  year: number;
  /** 올해 세운 간지 */
  yearGanzhi: string;
  dayStem: string;
  rows: MonthRow[];
  good: number[];
  care: number[];
  turn: { month: number; dir: "up" | "down" } | null;
  /** 신년운이면 null: 한 해 전체만 다뤄요 */
  thisMonth: ThisMonth | null;
}

/** 십성마다 그 달의 분위기를 쉬운 말로 (AI 가 용어 대신 이 말결로 풀어 써요) */
export const GOD_MOOD: Record<TenGod, string> = {
  비견: "내 페이스를 찾는 달(나와 비슷한 힘, 경쟁·동료)",
  겁재: "활기는 넘치지만 지출과 말을 챙겨야 하는 달",
  식신: "여유 있게 실력이 나오는 달",
  상관: "표현이 살아나지만 말끝을 부드럽게 해야 하는 달",
  편재: "움직일수록 기회가 보이는 달",
  정재: "차곡차곡 쌓이는 달",
  편관: "바쁘고 압박이 있지만 해내면 남는 달",
  정관: "믿음과 인정이 쌓이는 달",
  편인: "생각을 정리하고 방향을 잡는 달",
  정인: "도움이 들어오고 충전되는 달",
};

/** 주제별로 달마다 무엇을 짚을지 */
export const MONTH_FOCUS: Record<ReadingTopic, string> = {
  general: "기분·관계·돈·일상 리듬 중 그 달에 제일 두드러지는 것",
  success: "일·성과·평가와 인정·동료·윗사람과의 관계, 지원·제안·마감 같은 타이밍",
  money: "들어오는 돈과 나가는 돈, 큰 결제·계약·정산 타이밍, 새는 곳 점검",
  love: "만남·표현·답장과 연락, 감정 기복, 관계의 거리 두기와 다가가기",
  marriage: "서로의 일정 맞추기, 대화·약속 정하기, 가족·양가 행사, 관계를 지키는 습관",
  health: "잠·식사·움직임 리듬과 마음 컨디션 관리 습관 (병·약·병원 이야기는 금지, 생활 습관만)",
  study: "새해 다짐·습관이 붙는 때와 흔들리는 때, 분기별 마음가짐",
};

function favoredGods(topic: ReadingTopic, gender: Gender): TenGod[] {
  switch (topic) {
    case "success": return ["정관", "편관", "정인", "식신"];
    case "money": return ["정재", "편재", "식신"];
    case "love":
    case "marriage": return gender === "female" ? ["정관", "편관", "식신"] : ["정재", "편재", "식신"];
    case "health": return ["정인", "식신", "비견"];
    default: return [];
  }
}

const EL_BY_HANJA: Record<string, string> = { 木: "wood", 火: "fire", 土: "earth", 金: "metal", 水: "water", 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" };

function yongElements(yong: string[] | undefined): Set<string> {
  const out = new Set<string>();
  for (const y of yong ?? []) {
    const c = y.trim()[0];
    const st = STEMS.find((s) => s.hanja === c);
    const el = st ? st.element : EL_BY_HANJA[c ?? ""];
    if (el) out.add(el);
  }
  return out;
}

const elOf = (stem: string): string => STEMS.find((s) => s.hanja === stem)?.element ?? "";

/** 그 날짜(한국 날짜)의 월주. 절기에 따라 바뀌어요. */
function monthPillar(y: number, m: number, d: number): { stem: string; branch: string } {
  const p = calculateSaju({ year: y, month: m, day: d, hour: 12, minute: 0, gender: "female", calendar: "solar" }).month;
  return { stem: p.stem, branch: p.branch };
}

/** 원국 네 기둥 문자열 */
function natalOf(chart: SajuChart): Partial<Record<PosKey, string>> {
  const n: Partial<Record<PosKey, string>> = { year: chart.year.stem + chart.year.branch, month: chart.month.stem + chart.month.branch, day: chart.day.stem + chart.day.branch };
  if (chart.hour) n.hour = chart.hour.stem + chart.hour.branch;
  return n;
}

function rowOf(year: number, month: number, natal: Partial<Record<PosKey, string>>, dayStem: string, fav: TenGod[], yongEl: Set<string>, nowKey: number | null): MonthRow {
  const p = monthPillar(year, month, 15);
  const ganzhi = p.stem + p.branch;
  const stemGod = tenGodOf(dayStem, p.stem);
  const branchGod = tenGodOf(dayStem, mainStemOf(p.branch));
  const ints = interactions(natal, { label: `${month}월`, ganzhi });
  let adj = 0;
  for (const x of ints) adj += x.kind === "합" ? 3 : x.kind === "충" ? -6 : x.kind === "형" ? -4 : -2;
  adj = Math.max(-10, Math.min(6, adj));
  const yong = yongEl.has(elOf(p.stem)) || yongEl.has(elOf(mainStemOf(p.branch)));
  const score =
    GOD_SCORE[stemGod] * 0.55 + GOD_SCORE[branchGod] * 0.45 + adj + (fav.includes(stemGod) ? 4 : 0) + (fav.includes(branchGod) ? 2 : 0) + (yongEl.has(elOf(p.stem)) ? 3 : yong ? 1.5 : 0);
  return {
    month,
    ganzhi,
    stemGod,
    branchGod,
    rel: ints.slice(0, 2).map((x) => x.text.split(" — ")[0]),
    yong,
    score: Math.round(score * 10) / 10,
    past: nowKey !== null && month < nowKey,
  };
}

/** 올해(한국 날짜 기준) 월별 흐름을 계산해요. 신년운(study)은 now 의 해를 그대로 쓰고 이번 달은 다루지 않아요. */
export function buildMonthlyFlow(chart: SajuChart, topic: ReadingTopic, gender: Gender, now: Date, yong?: string[]): MonthlyFlow | null {
  try {
    const today: CivilDate = kstToday(now);
    const year = today.year;
    const newYear = topic === "study";
    const natal = natalOf(chart);
    const dayStem = chart.day.stem;
    const fav = favoredGods(topic, gender);
    const yongEl = yongElements(yong);
    const nowKey = newYear ? null : today.month;
    const rows = Array.from({ length: 12 }, (_, i) => rowOf(year, i + 1, natal, dayStem, fav, yongEl, nowKey));

    // 고를 달: 아직 안 온 달을 먼저 고르고(이번 달은 따로 자세히 다뤄요), 모자라면 지난 달로 채워요(지난 달 표시). 신년운은 한 해 전체.
    const order = (a: MonthRow, b: MonthRow) => Number(a.past) - Number(b.past) || b.score - a.score || a.month - b.month;
    const pool = [...(newYear ? rows : rows.filter((r) => r.month !== nowKey))].sort(order);
    const good: number[] = [];
    for (const r of pool) {
      if (good.length === 2) break;
      // 첫 번째는 무조건, 두 번째는 충분히 좋은 달만 (점수가 낮은 달을 "좋은 달"이라 부르지 않아요)
      if ((good.length === 0 || r.score >= GOOD_MIN) && good.every((g) => Math.abs(g - r.month) >= 2)) good.push(r.month);
    }
    const care: number[] = [];
    for (const r of [...pool].sort((a, b) => Number(a.past) - Number(b.past) || a.score - b.score || a.month - b.month)) {
      if (care.length === 1) break;
      if (!good.includes(r.month)) care.push(r.month);
    }
    // 전환점: 앞 달과 점수 차이가 가장 큰 달 (이미 고른 달·이번 달 제외)
    let turn: MonthlyFlow["turn"] = null;
    let best = 0;
    for (const r of pool) {
      if (r.month === 1 || good.includes(r.month) || care.includes(r.month)) continue;
      const d = r.score - rows[r.month - 2].score;
      if (Math.abs(d) > best) {
        best = Math.abs(d);
        turn = { month: r.month, dir: d >= 0 ? "up" : "down" };
      }
    }

    let thisMonth: ThisMonth | null = null;
    if (!newYear) {
      const row = rows[today.month - 1];
      const ranked = [...rows].sort((a, b) => b.score - a.score || a.month - b.month);
      // 이달 초에 아직 절기가 안 왔으면 지난달 기운이 남아 있어요 (예: 1월 초는 아직 子月)
      let early: ThisMonth["early"] = null;
      const nowP = monthPillar(today.year, today.month, today.day);
      if (nowP.branch !== row.ganzhi[1]) {
        let sw = today.day + 1;
        while (sw <= 28 && monthPillar(today.year, today.month, sw).branch !== row.ganzhi[1]) sw += 1;
        early = { untilDay: sw - 1, ganzhi: nowP.stem + nowP.branch, stemGod: tenGodOf(dayStem, nowP.stem), branchGod: tenGodOf(dayStem, mainStemOf(nowP.branch)) };
      }
      thisMonth = { month: today.month, day: today.day, row, rank: ranked.findIndex((r) => r.month === today.month) + 1, early };
    }

    const sy = calculateSaju({ year, month: 6, day: 15, hour: 12, minute: 0, gender: "female", calendar: "solar" }).year;
    return { year, yearGanzhi: sy.stem + sy.branch, dayStem, rows, good: good.sort((a, b) => a - b), care, turn, thisMonth };
  } catch {
    return null;
  }
}

const GOOD_MIN = 76;

const hangulOf = (gz: string): string => (STEMS.find((x) => x.hanja === gz[0])?.hangul ?? "") + (BRANCHES.find((x) => x.hanja === gz[1])?.hangul ?? "");
const gzLabel = (gz: string): string => `${hangulOf(gz)}(${gz})`;

const gzStem = (st: string): string => `${STEMS.find((x) => x.hanja === st)?.hangul ?? ""}(${st})`;

const relText = (r: MonthRow) => (r.rel.length ? `원국과 ${r.rel.join("·")}` : "원국과 특별한 합충 없음");

/** AI 에게 넘기는 글. 여기 적힌 달·간지·합충만 쓰게 해요. */
export function monthlyFlowPrompt(f: MonthlyFlow, topic: ReadingTopic): string {
  const line = (r: MonthRow) => `${r.month}월 ${gzLabel(r.ganzhi)} [천간 ${r.stemGod}·지지 ${r.branchGod}${r.yong ? " · 필요한 기운이 들어옴" : ""}] ${relText(r)}${r.past ? " [이미 지난 달]" : ""}`;
  const tag = (m: number, label: string) => `- ${label}: ${line(f.rows[m - 1])} → 분위기 "${GOD_MOOD[f.rows[m - 1].stemGod]}"`;
  const out: string[] = [];
  out.push(`[월별 근거] 코드가 이 사람의 일간(${gzStem(f.dayStem)})과 ${f.year}년 세운 ${gzLabel(f.yearGanzhi)}, 그리고 올해 각 달의 월주로 계산한 값이야. 아래에 적힌 달·간지·합충만 쓰고, 다른 달이나 간지·합충은 지어내지 마. 십성 이름(식신·편관 등)은 본문에 쓰지 말고 쉬운 말로 풀고, 간지는 달마다 한 번만 '3월 계묘(癸卯)월'처럼 곁들여. 달마다 주제 초점(${MONTH_FOCUS[topic]})에 맞춰 무엇이 유리한지·무엇을 조심할지·어떻게 행동하면 좋은지를 구체적으로 써.`);
  f.good.forEach((m, i) => out.push(tag(m, `좋은 달 ${i + 1}`)));
  f.care.forEach((m) => out.push(tag(m, "조심할 달")));
  if (f.turn) out.push(tag(f.turn.month, `전환점이 되는 달(앞 달보다 흐름이 ${f.turn.dir === "up" ? "올라가는" : "내려가는"} 쪽)`));
  if (f.thisMonth) {
    const t = f.thisMonth;
    out.push(`- 이번 달: 오늘은 ${t.month}월 ${t.day}일. ${line(t.row)} → 분위기 "${GOD_MOOD[t.row.stemGod]}". 올해 12개월 중 ${t.rank}번째로 좋은 흐름(1이 가장 좋음).`);
    if (t.early) out.push(`  (이번 달 초는 절기가 아직 안 와서 ${t.month}월 ${t.early.untilDay}일경까지는 지난달 기운 ${gzLabel(t.early.ganzhi)} [천간 ${t.early.stemGod}·지지 ${t.early.branchGod}]이 남아 있고, 그 뒤 ${gzLabel(t.row.ganzhi)} 기운으로 바뀌어. 이 점을 한 문장으로 짚어 줘)`);
  } else {
    out.push("- 이번 달 이야기는 쓰지 마(신년운은 한 해 전체 기준).");
  }
  out.push(`전체 달 참고(점수 높을수록 좋은 흐름): ${f.rows.map((r) => `${r.month}월 ${Math.round(r.score)}`).join(", ")}`);
  return out.join("\n");
}
