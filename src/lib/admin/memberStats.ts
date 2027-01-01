import { kstDay } from "@/lib/db/kst";

/*
 * 회원 기준 지표 집계(관리자 전용). 모든 계산은 서버 안에서 하고, 화면에는 숫자(건수·비율)만 내보내요.
 * 회원 번호·닉네임·생년월일·상담 내용·결제한 사람은 결과에 들어가지 않아요. 관리자 계정은 부르는 쪽에서 미리 빼요.
 * "활동일"은 회원이 행동을 남긴 날이에요: 뽑기 기록·도란톡 질문·(직접 켠 사람의) 도장. 사이트를 열기만 한 날은 알 수 없어서
 * 재방문율은 실제보다 낮게(하한) 나올 수 있어요. 익명 방문자 지표와는 기준이 달라서 숫자를 서로 비교하지 않아요.
 */
export interface MemberUser { id: string; created_at: string }
export interface ChatCreditRow { user_id: string; scope: string; free_left: number; updated_at: string }
export interface PayRefRow { user_ref: string; amount: number; paid_at: string; canceled_at: string | null }

export interface MemberInput {
  users: MemberUser[];
  profileIds: Set<string>;
  draws: Array<{ user_id: string; day: string }>;
  chat: ChatCreditRow[];
  stamps: Array<{ user_id: string; day: string }>;
  pays: PayRefRow[];
  /** 회원 번호 → 결제 기록에 적힌 되돌릴 수 없는 값 */
  refOf: (id: string) => string;
}

export interface Ratio { base: number; n: number }
export interface MemberStats {
  today: string;
  members: number;
  activation: { signups: number; profile: number; draw: number; chat: number };
  cohorts: Array<{ week: string; members: number; d1: Ratio; d7: Ratio; d30: Ratio }>;
  cohortTotal: { members: number; d1: Ratio; d7: Ratio; d30: Ratio };
  weekly: { activeMembers: number; avgDaysPerWeek: number | null };
  chat: { users28: number; twicePerWeek: number; exhaustedAny: number; dailyDays: number; dailyExhausted: number };
  purchase: {
    members: number;
    payers: number;
    orders: number;
    revenue: number;
    avgOrder: number | null;
    daysToFirst: { median: number | null; avg: number | null; n: number };
    repurchase30: Ratio;
    repurchase60: Ratio;
  };
}

const dayMs = 86_400_000;
const dayNum = (d: string) => Math.floor(Date.parse(d) / dayMs);
const addDays = (d: string, n: number) => new Date((dayNum(d) + n) * dayMs).toISOString().slice(0, 10);
/** 그 날이 든 주의 월요일 */
function weekStart(d: string): string {
  const dow = new Date(Date.parse(d)).getUTCDay(); // 0=일
  return addDays(d, -((dow + 6) % 7));
}
const round1 = (n: number) => Math.round(n * 10) / 10;

/** 도란톡 질문을 한 날: 하루 방(d:날짜)은 방 이름의 날짜, 나머지는 마지막 사용 시각의 한국 날짜 */
function chatDay(r: ChatCreditRow): string {
  const m = /^d:(\d{4}-\d{2}-\d{2})/.exec(r.scope);
  return m ? m[1] : kstDay(new Date(r.updated_at));
}

export function buildMemberStats(input: MemberInput, now: Date = new Date()): MemberStats {
  const today = kstDay(now);
  const ids = new Set(input.users.map((u) => u.id));
  const signDay = new Map(input.users.map((u) => [u.id, kstDay(new Date(u.created_at))] as const));

  const act = new Map<string, Set<string>>();
  const add = (id: string, day: string) => {
    if (!ids.has(id)) return;
    (act.get(id) ?? act.set(id, new Set()).get(id)!).add(day);
  };
  for (const r of input.draws) add(r.user_id, r.day);
  for (const r of input.stamps) add(r.user_id, r.day);
  const chatDays = new Map<string, Set<string>>();
  for (const r of input.chat) {
    if (!ids.has(r.user_id)) continue;
    const d = chatDay(r);
    add(r.user_id, d);
    (chatDays.get(r.user_id) ?? chatDays.set(r.user_id, new Set()).get(r.user_id)!).add(d);
  }

  // 활성화·코호트는 최근 90일 가입자만 봐요(행동 기록을 92일치만 읽어서, 더 오래된 회원은 기간이 모자라요)
  const recent = new Set([...ids].filter((id) => dayNum(today) - dayNum(signDay.get(id)!) <= 90));

  // 1. 활성화
  const drawUsers = new Set(input.draws.map((r) => r.user_id));
  const chatUsers = new Set(input.chat.map((r) => r.user_id));
  const count = (s: Iterable<string>) => [...s].filter((id) => recent.has(id)).length;
  const activation = { signups: recent.size, profile: count(input.profileIds), draw: count(drawUsers), chat: count(chatUsers) };

  // 2. 코호트(가입 주별)
  const ratio = (base: number, n: number): Ratio => ({ base, n });
  const within = (id: string, from: number, to: number) => {
    const s = signDay.get(id)!;
    const set = act.get(id);
    if (!set) return false;
    for (let k = from; k <= to; k++) if (set.has(addDays(s, k))) return true;
    return false;
  };
  const byWeek = new Map<string, string[]>();
  for (const u of input.users) {
    if (!recent.has(u.id)) continue;
    const w = weekStart(signDay.get(u.id)!);
    (byWeek.get(w) ?? byWeek.set(w, []).get(w)!).push(u.id);
  }
  const tally = (list: string[]) => {
    const t = { members: list.length, d1: ratio(0, 0), d7: ratio(0, 0), d30: ratio(0, 0) };
    for (const id of list) {
      const age = dayNum(today) - dayNum(signDay.get(id)!);
      if (age >= 1) {
        t.d1.base += 1;
        if (within(id, 1, 1)) t.d1.n += 1;
      }
      if (age >= 7) {
        t.d7.base += 1;
        if (within(id, 1, 7)) t.d7.n += 1;
      }
      if (age >= 30) {
        t.d30.base += 1;
        if (within(id, 1, 30)) t.d30.n += 1;
      }
    }
    return t;
  };
  const cohorts = [...byWeek.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([week, list]) => ({ week, ...tally(list) }));
  const cohortTotal = tally([...recent]);

  // 주당 활동일: 최근 28일에 한 번이라도 행동한 회원의 평균 (활동일 수 ÷ 4주)
  const from28 = addDays(today, -27);
  let activeMembers = 0;
  let daySum = 0;
  for (const [id, set] of act) {
    const n = [...set].filter((d) => d >= from28 && d <= today).length;
    if (n > 0) {
      activeMembers += 1;
      daySum += n;
    }
  }
  const weekly = { activeMembers, avgDaysPerWeek: activeMembers > 0 ? round1(daySum / activeMembers / 4) : null };

  // 3. 도란톡: 주 2회 이상(같은 주에 질문한 날이 이틀 이상), 하루 무료 소진
  const chatStat = { users28: 0, twicePerWeek: 0, exhaustedAny: 0, dailyDays: 0, dailyExhausted: 0 };
  const exhaustedUsers = new Set<string>();
  for (const r of input.chat) {
    if (!ids.has(r.user_id)) continue;
    const d = chatDay(r);
    if (d < from28 || d > today || !r.scope.startsWith("d:")) continue;
    chatStat.dailyDays += 1;
    if (r.free_left === 0) {
      chatStat.dailyExhausted += 1;
      exhaustedUsers.add(r.user_id);
    }
  }
  chatStat.exhaustedAny = exhaustedUsers.size;
  for (const [id, set] of chatDays) {
    const recent = [...set].filter((d) => d >= from28 && d <= today);
    if (recent.length === 0) continue;
    chatStat.users28 += 1;
    const perWeek = new Map<string, number>();
    for (const d of recent) perWeek.set(weekStart(d), (perWeek.get(weekStart(d)) ?? 0) + 1);
    if ([...perWeek.values()].some((n) => n >= 2)) chatStat.twicePerWeek += 1;
    void id;
  }

  // 4. 구매
  const idOfRef = new Map<string, string>();
  for (const id of ids) idOfRef.set(input.refOf(id), id);
  const byUser = new Map<string, PayRefRow[]>();
  for (const p of input.pays) {
    if (p.canceled_at) continue;
    const id = idOfRef.get(p.user_ref);
    if (!id) continue; // 관리자·탈퇴 회원의 결제는 제외
    (byUser.get(id) ?? byUser.set(id, []).get(id)!).push(p);
  }
  let orders = 0;
  let revenue = 0;
  const gaps: number[] = [];
  const rep30 = ratio(0, 0);
  const rep60 = ratio(0, 0);
  for (const [id, list] of byUser) {
    list.sort((a, b) => a.paid_at.localeCompare(b.paid_at));
    orders += list.length;
    revenue += list.reduce((s, p) => s + (Number.isFinite(p.amount) ? p.amount : 0), 0);
    const firstDay = kstDay(new Date(list[0].paid_at));
    gaps.push(Math.max(0, dayNum(firstDay) - dayNum(signDay.get(id)!)));
    const sinceFirst = dayNum(today) - dayNum(firstDay);
    for (const [win, r] of [[30, rep30], [60, rep60]] as const) {
      if (sinceFirst < win) continue; // 아직 기간이 안 지난 사람은 계산에 넣지 않아요
      r.base += 1;
      if (list.slice(1).some((p) => dayNum(kstDay(new Date(p.paid_at))) - dayNum(firstDay) <= win)) r.n += 1;
    }
  }
  gaps.sort((a, b) => a - b);
  const median = gaps.length === 0 ? null : gaps.length % 2 ? gaps[(gaps.length - 1) / 2] : round1((gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2);
  const purchase = {
    members: ids.size,
    payers: byUser.size,
    orders,
    revenue,
    avgOrder: orders > 0 ? Math.round(revenue / orders) : null,
    daysToFirst: { median, avg: gaps.length ? round1(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null, n: gaps.length },
    repurchase30: rep30,
    repurchase60: rep60,
  };

  return { today, members: ids.size, activation, cohorts, cohortTotal, weekly, chat: chatStat, purchase };
}

/** 5. 경로(UTM 이름표)별 가입·결제. 익명 방문 기록(가입 이벤트)과 주문에 붙은 경로 이름표를 합쳐요. 회원 단위가 아니에요. */
export interface SrcPay { src: string; signup: number; orders: number; amount: number; rate: number | null }
export function srcPayRates(rows: Array<{ src: string; event: string; n: number }>, pay: Array<{ src: string; orders: number; amount: number }>): SrcPay[] {
  const signup = new Map<string, number>();
  for (const r of rows) if (r.event === "signup") signup.set(r.src, (signup.get(r.src) ?? 0) + r.n);
  const payMap = new Map(pay.map((p) => [p.src, p] as const));
  const srcs = new Set([...signup.keys(), ...payMap.keys()]);
  return [...srcs]
    .map((src) => {
      const s = signup.get(src) ?? 0;
      const p = payMap.get(src);
      return { src, signup: s, orders: p?.orders ?? 0, amount: p?.amount ?? 0, rate: s > 0 && p ? Math.round((p.orders / s) * 1000) / 10 : s > 0 ? 0 : null };
    })
    .filter((r) => r.signup > 0 || r.orders > 0)
    .sort((a, b) => b.amount - a.amount || b.signup - a.signup);
}
