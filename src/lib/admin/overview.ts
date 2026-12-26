import { estimateKrw } from "@/lib/ai/aiTools";
import { kstDay } from "@/lib/db/kst";
import { PREMIUM_COINS } from "@/lib/spendPlan";
import { CHANNELS, channelOf, type ChannelId } from "./channels";
import { daysBetween, sinceDayFor } from "./stats";

/** 관리자 "요약·상담실·프리미엄·비용" 탭에 내려주는 집계. 회원 번호·글은 들어 있지 않아요. */
export interface Pair { today: number; yesterday: number }

/** 최근 14일 흐름과 "최근 7일 vs 직전 7일" 비교 (오늘은 진행 중이라 하루치끼리 비교하면 흔들려서 함께 보여줘요) */
export type TrendKey = "newVisitors" | "signups" | "draws" | "chatQuestions" | "aiKrw" | "coinUsed";
export interface Trend { series: Array<{ day: string; v: number }>; week: Pair }

export interface ChannelStat {
  id: ChannelId;
  label: string;
  icon: string;
  sns: boolean;
  visit: number;
  bday: number;
  drawDone: number;
  signup: number;
  /** 이 채널 안의 이름표별 방문 (예: utm:insta_profile) */
  tags: Array<{ src: string; visit: number; drawDone: number }>;
}

export interface Overview {
  days: number;
  today: string;
  /** 오늘 한눈에 (어제 대비) */
  kpi: { newVisitors: Pair; signups: Pair; draws: Pair; chatQuestions: Pair; aiKrw: Pair; coinUsed: Pair; coinGranted: Pair };
  /** 숫자 카드별 14일 흐름과 주간 비교 (today=최근 7일 합, yesterday=직전 7일 합) */
  trend: Record<TrendKey, Trend>;
  /** 기간 합계 */
  totals: { visitors: number; signups: number; draws: number; users: number; drawsAll: number; reviews: number };
  /** 핵심 흐름: 방문자(사람 수) */
  funnel: Array<{ key: string; label: string; n: number }>;
  /** 재방문: base 는 계산할 수 있는 새 방문자 수, n 은 다시 온 사람 수 */
  retention: { d1: { base: number; n: number }; d7: { base: number; n: number }; periodVisitors: number; returning: number };
  /** 처음 온 경로별 */
  sources: Array<{ src: string; visit: number; drawDone: number }>;
  /** SNS 채널별 유입 (방문 많은 순. SNS 채널은 0명이어도 포함) */
  channels: ChannelStat[];
  dailyVisitors: Array<{ day: string; visitors: number; fresh: number }>;
  premium: { starts: number; refunds: number; done: number; coinsGranted: number; coinsUsed: number; demoBuyCoins: number; todayStarts: number };
  ai: { todayKrw: number; periodKrw: number; byDay: Array<{ day: string; krw: number; calls: number }>; budgetKrw: number | null; unknownPrice: boolean };
  chat: { users: number; q: number; clarify: number; unable: number; risk: number; coinBuys: number; hasStats: boolean };
  alerts: Array<{ level: "bad" | "warn" | "good"; title: string; note?: string }>;
}

interface Input {
  days: number;
  now?: Date;
  daily: Array<{ day: string; visitors: number; fresh: number }>;
  signups: Array<{ created_at: string }>;
  draws: Array<{ day: string }>;
  totals: { users: number; draws: number; reviews: number };
  aiRows: Array<{ day: string; model: string; calls: number; input: number; output: number }>;
  coinRows: Array<{ kind: string; delta: number; created_at: string }>;
  funnelRows: Array<{ src: string; event: string; n: number }>;
  visitorRows: { firstDays: Array<{ vid: string; first_day: string }>; visits: Array<{ vid: string; day: string }> };
  chatStats: Array<{ day: string; kind: string; n: number }>;
  chatUsers: number;
  budgetKrw?: number | null;
}

const dayPlus = (day: string, n: number): string => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const pair = (by: Map<string, number>, today: string): Pair => ({ today: by.get(today) ?? 0, yesterday: by.get(dayPlus(today, -1)) ?? 0 });
const add = (m: Map<string, number>, k: string, v: number) => m.set(k, (m.get(k) ?? 0) + v);

export function buildOverview(i: Input): Overview {
  const now = i.now ?? new Date();
  const today = kstDay(now);
  const since = sinceDayFor(i.days, now);

  const fresh = new Map(i.daily.map((d) => [d.day, d.fresh] as const));
  const signupBy = new Map<string, number>();
  for (const s of i.signups) add(signupBy, kstDay(new Date(s.created_at)), 1);
  const drawBy = new Map<string, number>();
  for (const d of i.draws) add(drawBy, d.day, 1);
  const chatBy = new Map<string, number>();
  for (const c of i.chatStats) if (c.kind === "q" || c.kind === "clarify" || c.kind === "unable" || c.kind === "risk") add(chatBy, c.day, c.n);

  const aiBy = new Map<string, { krw: number; calls: number }>();
  let unknownPrice = false;
  for (const r of i.aiRows) {
    const k = estimateKrw(r.model, r.input, r.output);
    if (k === null && r.calls > 0) unknownPrice = true;
    const cur = aiBy.get(r.day) ?? { krw: 0, calls: 0 };
    aiBy.set(r.day, { krw: cur.krw + (k ?? 0), calls: cur.calls + r.calls });
  }
  const aiKrwBy = new Map([...aiBy].map(([d, v]) => [d, v.krw] as const));

  // 조약돌
  const usedBy = new Map<string, number>();
  const grantBy = new Map<string, number>();
  let premiumStarts = 0, premiumRefunds = 0, coinsGranted = 0, coinsUsed = 0, demoBuyCoins = 0, chatBuys = 0, todayStarts = 0;
  for (const r of i.coinRows) {
    const day = kstDay(new Date(r.created_at));
    const inPeriod = day >= since;
    if (r.delta < 0) {
      add(usedBy, day, -r.delta);
      if (inPeriod) coinsUsed += -r.delta;
      if (r.kind === "chat_buy" && inPeriod) chatBuys += 1;
      if (r.kind === "spend" && r.delta <= -PREMIUM_COINS && inPeriod) {
        premiumStarts += 1;
        if (day === today) todayStarts += 1;
      }
    } else if (r.kind === "refund") {
      if (r.delta >= PREMIUM_COINS && inPeriod) premiumRefunds += 1;
    } else {
      add(grantBy, day, r.delta);
      if (inPeriod) coinsGranted += r.delta;
      if (r.kind === "demo_buy" && inPeriod) demoBuyCoins += r.delta;
    }
  }

  // 핵심 흐름
  const ev = new Map<string, number>();
  for (const r of i.funnelRows) add(ev, r.event, r.n);
  const funnel = [
    { key: "visit", label: "방문" },
    { key: "draw_start", label: "뽑기 시작" },
    { key: "login_done", label: "로그인 완료" },
    { key: "draw_done", label: "뽑기 완료" },
  ].map((s) => ({ ...s, n: ev.get(s.key) ?? 0 }));

  // 처음 온 경로
  const bySrc = new Map<string, { visit: number; drawDone: number }>();
  for (const r of i.funnelRows) {
    const cur = bySrc.get(r.src) ?? { visit: 0, drawDone: 0 };
    if (r.event === "visit") cur.visit += r.n;
    if (r.event === "draw_done") cur.drawDone += r.n;
    bySrc.set(r.src, cur);
  }
  const sources = [...bySrc].map(([src, v]) => ({ src, ...v })).sort((a, b) => b.visit - a.visit).slice(0, 8);

  // SNS 채널별 묶음
  const chMap = new Map<ChannelId, ChannelStat>(CHANNELS.map((c) => [c.id, { ...c, visit: 0, bday: 0, drawDone: 0, signup: 0, tags: [] }]));
  for (const [src, v] of bySrc) {
    const ch = chMap.get(channelOf(src))!;
    ch.visit += v.visit;
    ch.drawDone += v.drawDone;
    if (v.visit > 0) ch.tags.push({ src, visit: v.visit, drawDone: v.drawDone });
  }
  for (const r of i.funnelRows) {
    const ch = chMap.get(channelOf(r.src))!;
    if (r.event === "bday_read") ch.bday += r.n;
    if (r.event === "signup") ch.signup += r.n;
  }
  const channels = [...chMap.values()]
    .filter((c) => c.sns || c.visit > 0)
    .map((c) => ({ ...c, tags: c.tags.sort((a, b) => b.visit - a.visit).slice(0, 5) }))
    .sort((a, b) => b.visit - a.visit);

  // 재방문
  const daysOf = new Map<string, Set<string>>();
  for (const v of i.visitorRows.visits) {
    const s = daysOf.get(v.vid) ?? new Set<string>();
    s.add(v.day);
    daysOf.set(v.vid, s);
  }
  const ret = { d1: { base: 0, n: 0 }, d7: { base: 0, n: 0 }, periodVisitors: daysOf.size, returning: [...daysOf.values()].filter((s) => s.size >= 2).length };
  for (const f of i.visitorRows.firstDays) {
    const s = daysOf.get(f.vid) ?? new Set<string>();
    if (dayPlus(f.first_day, 1) <= today) {
      ret.d1.base += 1;
      if (s.has(dayPlus(f.first_day, 1))) ret.d1.n += 1;
    }
    if (dayPlus(f.first_day, 7) <= today) {
      ret.d7.base += 1;
      if ([1, 2, 3, 4, 5, 6, 7].some((k) => s.has(dayPlus(f.first_day, k)))) ret.d7.n += 1;
    }
  }

  const chatSum = (kind: string) => i.chatStats.filter((c) => c.kind === kind && c.day >= since).reduce((a, c) => a + c.n, 0);
  const chat = { users: i.chatUsers, q: chatSum("q"), clarify: chatSum("clarify"), unable: chatSum("unable"), risk: chatSum("risk"), coinBuys: chatBuys, hasStats: i.chatStats.length > 0 };

  const range = daysBetween(dayPlus(today, -13), today);
  const mkTrend = (by: Map<string, number>): Trend => {
    const series = range.map((d) => ({ day: d, v: by.get(d) ?? 0 }));
    const sum = (rows: typeof series) => rows.reduce((a, r) => a + r.v, 0);
    return { series, week: { today: sum(series.slice(7)), yesterday: sum(series.slice(0, 7)) } };
  };
  const byDay = range.map((d) => ({ day: d, krw: aiKrwBy.get(d) ?? 0, calls: aiBy.get(d)?.calls ?? 0 }));
  const ai = { todayKrw: aiKrwBy.get(today) ?? 0, periodKrw: byDay.reduce((a, d) => a + d.krw, 0), byDay, budgetKrw: i.budgetKrw ?? null, unknownPrice };

  const premium = { starts: premiumStarts, refunds: premiumRefunds, done: Math.max(0, premiumStarts - premiumRefunds), coinsGranted, coinsUsed, demoBuyCoins, todayStarts };

  // 이상 신호: 평소와 다를 때만
  const alerts: Overview["alerts"] = [];
  const aiY = aiKrwBy.get(dayPlus(today, -1)) ?? 0;
  if (ai.budgetKrw && ai.todayKrw >= ai.budgetKrw) alerts.push({ level: "bad", title: "오늘 AI 추정 비용이 알림 기준을 넘었어", note: `약 ${Math.round(ai.todayKrw).toLocaleString("ko-KR")}원 / 기준 ${ai.budgetKrw.toLocaleString("ko-KR")}원` });
  else if (ai.todayKrw >= 1000 && aiY > 0 && ai.todayKrw >= aiY * 2) alerts.push({ level: "warn", title: "AI 비용이 어제의 2배 넘게 늘었어", note: `어제 약 ${Math.round(aiY).toLocaleString("ko-KR")}원 → 오늘 약 ${Math.round(ai.todayKrw).toLocaleString("ko-KR")}원` });
  if (premium.starts >= 3 && premium.refunds / premium.starts >= 0.3) alerts.push({ level: "bad", title: "프리미엄이 많이 실패해 조약돌이 돌아갔어", note: `시작 ${premium.starts}건 중 ${premium.refunds}건 되돌림` });
  if (chat.risk > 0) alerts.push({ level: "warn", title: `위기 표현으로 감지된 상담이 ${chat.risk}건 있었어`, note: "내용은 저장하지 않아요. 안내 문구가 잘 나갔는지 점검해 보세요." });
  if (chat.q + chat.clarify + chat.unable > 0 && chat.unable / (chat.q + chat.clarify + chat.unable) >= 0.1) alerts.push({ level: "warn", title: "‘정확히 답할 수 없음’ 비율이 10%를 넘었어" });
  const order = { bad: 0, warn: 1, good: 2 } as const;
  alerts.sort((a, b) => order[a.level] - order[b.level]);
  if (alerts.length === 0) alerts.push({ level: "good", title: "특별히 평소와 다른 신호는 없어" });

  return {
    days: i.days,
    today,
    kpi: {
      newVisitors: pair(fresh, today),
      signups: pair(signupBy, today),
      draws: pair(drawBy, today),
      chatQuestions: pair(chatBy, today),
      aiKrw: pair(aiKrwBy, today),
      coinUsed: pair(usedBy, today),
      coinGranted: pair(grantBy, today),
    },
    trend: {
      newVisitors: mkTrend(fresh),
      signups: mkTrend(signupBy),
      draws: mkTrend(drawBy),
      chatQuestions: mkTrend(chatBy),
      aiKrw: mkTrend(aiKrwBy),
      coinUsed: mkTrend(usedBy),
    },
    totals: { visitors: ev.get("visit") ?? 0, signups: [...signupBy.entries()].filter(([d]) => d >= since).reduce((a, [, n]) => a + n, 0), draws: [...drawBy.entries()].filter(([d]) => d >= since).reduce((a, [, n]) => a + n, 0), users: i.totals.users, drawsAll: i.totals.draws, reviews: i.totals.reviews },
    funnel,
    retention: ret,
    sources,
    channels,
    dailyVisitors: i.daily.filter((d) => d.day >= since),
    premium,
    ai,
    chat,
    alerts,
  };
}
