"use client";

import type { ReactNode } from "react";
import type { Overview, Pair, Trend } from "@/lib/admin/overview";
import type { ChannelStat } from "@/lib/admin/overview";
import AiUsageSection from "./AiUsageSection";
import FunnelSection from "./FunnelSection";
import LandingFlowCard from "./LandingFlowCard";
import SignupStatsSection from "./SignupStatsSection";
import KakaoChannelStats from "./KakaoChannelStats";
import PremiumReadStats from "./PremiumReadStats";
import MemberStatsSection from "./MemberStatsSection";
import type { LandingFlow } from "@/lib/admin/landingFlow";

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";
const H2 = "font-serifKr font-bold text-base text-hanok-ink";
const n0 = (n: number) => Math.round(n).toLocaleString("ko-KR");
const won = (n: number) => `₩${n0(n)}`;
const pct = (n: number, base: number) => (base > 0 ? `${Math.round((n / base) * 100)}%` : "-");
/** 사람 수가 적으면 비율이 크게 흔들려서 흐리게 보여요 */
const SMALL = 10;

function Delta({ p, money = false, invert = false }: { p: Pair; money?: boolean; invert?: boolean }) {
  const d = p.today - p.yesterday;
  if (d === 0) return <span className="ml-1 text-[11px] text-gray-400">― 어제와 같아</span>;
  const good = invert ? d < 0 : d > 0;
  const txt = money ? won(Math.abs(d)) : n0(Math.abs(d));
  return (
    <span className={`ml-1 text-[11px] font-bold ${good ? "text-emerald-600" : "text-orange-600"}`}>
      {d > 0 ? "▲" : "▼"} {txt}
    </span>
  );
}

/** 숫자 카드 아래 작은 14일 막대 (맨 오른쪽이 오늘) */
function MiniBars({ rows }: { rows: Array<{ day: string; v: number }> }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div aria-hidden="true" className="mt-2 flex h-7 items-end gap-[2px]">
      {rows.map((r, i) => (
        <div key={r.day} title={`${r.day}: ${n0(r.v)}`} className={`min-w-[2px] flex-1 rounded-t-[2px] ${i === rows.length - 1 ? "bg-hanok-brown" : "bg-hanok-amber/60"}`} style={{ height: `${Math.max(6, (r.v / max) * 100)}%`, opacity: r.v === 0 ? 0.3 : 1 }} />
      ))}
    </div>
  );
}

/** 최근 7일 합계가 직전 7일보다 얼마나 늘고 줄었는지 (표본이 너무 적으면 %는 숨겨요) */
function WeekLine({ t, money = false, invert = false }: { t: Trend; money?: boolean; invert?: boolean }) {
  const { today: cur, yesterday: prev } = t.week;
  const fmt = (n: number) => (money ? won(n) : n0(n));
  let chg: ReactNode = <span className="text-gray-400">비교할 기록 없음</span>;
  if (prev > 0 && prev + cur >= 5) {
    const d = Math.round(((cur - prev) / prev) * 100);
    const good = invert ? d < 0 : d > 0;
    chg = d === 0 ? <span className="text-gray-400">― 직전 7일과 같아</span> : <span className={`font-bold ${good ? "text-emerald-600" : "text-orange-600"}`}>{d > 0 ? "▲" : "▼"} {Math.abs(d)}%</span>;
  } else if (prev === 0 && cur > 0) chg = <span className="font-bold text-emerald-600">▲ 새로 생겼어</span>;
  return <div className="mt-1 text-[11px] text-gray-500">최근 7일 {fmt(cur)} · {chg}</div>;
}

function Kpi({ label, p, t, money = false, invert = false, testId }: { label: string; p: Pair; t: Trend; money?: boolean; invert?: boolean; testId: string }) {
  return (
    <div className="rounded-2xl border border-hanok-line bg-white px-3.5 py-3" data-testid={testId}>
      <div className="text-[11px] font-bold text-gray-500">{label}</div>
      <div className="mt-0.5 flex items-baseline">
        <span className="font-serifKr text-2xl font-black tabular-nums text-hanok-ink">{money ? won(p.today) : n0(p.today)}</span>
        <Delta p={p} money={money} invert={invert} />
      </div>
      <WeekLine t={t} money={money} invert={invert} />
      <MiniBars rows={t.series} />
    </div>
  );
}

/** 맨 위 신호등: 가장 급한 신호 하나와 전체 개수 */
function StatusBanner({ o }: { o: Overview }) {
  const top = o.alerts[0];
  const bad = o.alerts.filter((a) => a.level === "bad").length;
  const warn = o.alerts.filter((a) => a.level === "warn").length;
  const tone = top.level === "bad" ? "border-red-200 bg-red-50 text-red-800" : top.level === "warn" ? "border-amber-200 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-800";
  const icon = top.level === "bad" ? "🚨" : top.level === "warn" ? "⚠️" : "✅";
  return (
    <div data-testid="status-banner" data-level={top.level} role="status" className={`rounded-2xl border px-4 py-3 ${tone}`}>
      <div className="flex items-start gap-2">
        <span aria-hidden="true" className="text-lg leading-6">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-bold">{top.level === "good" ? "지금은 괜찮아요" : top.title}</p>
          <p className="text-[11px] opacity-80">
            {top.level === "good" ? top.title : top.note ?? ""}
            {(bad > 0 || warn > 0) && <span> {top.note ? "· " : ""}확인할 신호 {bad > 0 ? `급함 ${bad}` : ""}{bad > 0 && warn > 0 ? " · " : ""}{warn > 0 ? `주의 ${warn}` : ""}</span>}
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, testId }: { label: string; value: ReactNode; sub?: ReactNode; testId?: string }) {
  return (
    <div className="rounded-2xl border border-hanok-line bg-white px-3.5 py-3" data-testid={testId}>
      <div className="text-[11px] font-bold text-gray-500">{label}</div>
      <div className="mt-0.5 font-serifKr text-2xl font-black tabular-nums text-hanok-ink">{value}</div>
      {sub && <div className="text-[11px] text-gray-400">{sub}</div>}
    </div>
  );
}

function Spark({ rows, label }: { rows: Array<{ day: string; v: number }>; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div>
      <div role="img" aria-label={label} className="flex h-14 items-end gap-[3px]">
        {rows.map((r) => (
          <div key={r.day} title={`${r.day}: ${n0(r.v)}`} className="min-w-[2px] flex-1 rounded-t-sm bg-hanok-amber" style={{ height: `${Math.max(3, (r.v / max) * 100)}%`, opacity: r.v === 0 ? 0.25 : 1 }} />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-gray-400">
        <span>{rows[0]?.day.slice(5)}</span>
        <span>{rows[rows.length - 1]?.day.slice(5)}</span>
      </div>
    </div>
  );
}

function Rate({ label, n, base, bad = 0.1 }: { label: string; n: number; base: number; bad?: number }) {
  const r = base > 0 ? n / base : 0;
  return (
    <tr className="border-t border-hanok-line">
      <td className="py-1.5 pr-2 text-gray-700">{label}</td>
      <td className="py-1.5 pr-2 text-right tabular-nums">{n0(n)}건</td>
      <td className="py-1.5 pr-2 text-right tabular-nums">{pct(n, base)}</td>
      <td className={`py-1.5 text-right text-[11px] font-bold ${base < SMALL ? "text-gray-300" : r > bad ? "text-orange-600" : "text-emerald-600"}`}>{base < SMALL ? "표본 적음" : r > bad ? "살펴볼 것" : "정상"}</td>
    </tr>
  );
}

/** 가로 한 줄 구성비 막대 (색 + 아래 범례) */
function Split({ parts, testId }: { parts: Array<{ label: string; n: number; color: string }>; testId: string }) {
  const sum = parts.reduce((a, p) => a + p.n, 0);
  if (sum === 0) return null;
  return (
    <div data-testid={testId} className="mt-3">
      <div role="img" aria-label={parts.map((p) => `${p.label} ${pct(p.n, sum)}`).join(", ")} className="flex h-3.5 overflow-hidden rounded-full bg-hanok-sand">
        {parts.filter((p) => p.n > 0).map((p) => <span key={p.label} title={`${p.label} ${n0(p.n)}건`} className={p.color} style={{ width: `${(p.n / sum) * 100}%` }} />)}
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-gray-600">
        {parts.map((p) => <li key={p.label}><span aria-hidden="true" className={`mr-1 inline-block h-2 w-2 rounded-full ${p.color}`} />{p.label} {pct(p.n, sum)}</li>)}
      </ul>
    </div>
  );
}

/** SNS 채널별 유입: 어느 채널에서 몇 명이 오고, 그중 몇 명이 뽑기까지 가는지 */
function SnsChannels({ o, days }: { o: Overview; days: number }) {
  const total = o.channels.reduce((a, c) => a + c.visit, 0);
  const snsTotal = o.channels.filter((c) => c.sns).reduce((a, c) => a + c.visit, 0);
  const max = Math.max(1, ...o.channels.map((c) => c.visit));
  const top = o.channels.find((c) => c.sns && c.visit > 0);
  const best = o.channels.filter((c) => c.sns && c.visit >= SMALL).sort((a, b) => b.drawDone / b.visit - a.drawDone / a.visit)[0];
  const silent = o.channels.filter((c) => c.sns && c.visit === 0 && ["instagram", "youtube", "threads", "kakao"].includes(c.id));
  return (
    <section className={CARD} data-testid="sns-channels">
      <h2 className={H2}>SNS 채널별 유입 <span className="text-[11px] font-normal text-gray-400">(최근 {days}일 · 처음 온 경로 기준 사람 수)</span></h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Stat testId="sns-total" label="SNS에서 온 사람" value={n0(snsTotal)} sub={`전체 방문 ${n0(total)}명 중 ${pct(snsTotal, total)}`} />
        <Stat testId="sns-top" label="가장 많이 오는 채널" value={top ? `${top.icon} ${top.label}` : "-"} sub={top ? `${n0(top.visit)}명 (SNS의 ${pct(top.visit, snsTotal)})` : "아직 없어"} />
      </div>
      {best && (
        <p data-testid="sns-best" className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
          ✅ 뽑기까지 가장 잘 이어지는 채널: {best.icon} {best.label} ({pct(best.drawDone, best.visit)} · 방문 {n0(best.visit)}명)
        </p>
      )}
      <ul className="mt-3 space-y-3">
        {o.channels.map((c) => (
          <li key={c.id} data-testid={`ch-${c.id}`} className={c.visit === 0 ? "opacity-60" : ""}>
            <div className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 font-bold text-gray-800">{c.icon} {c.label}</span>
              <span className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-hanok-sand" aria-hidden="true">
                <span className="absolute inset-y-0 left-0 rounded-full bg-hanok-amber" style={{ width: `${(c.visit / max) * 100}%` }} />
                <span className="absolute inset-y-0 left-0 rounded-full bg-hanok-brown" style={{ width: `${(c.drawDone / max) * 100}%` }} />
              </span>
              <span className="w-24 shrink-0 text-right tabular-nums text-gray-800">{n0(c.visit)}명 <span className="text-gray-400">{pct(c.visit, total)}</span></span>
            </div>
            {c.visit > 0 && (
              <p className="ml-[104px] mt-0.5 text-[11px] text-gray-500">
                한마디 {n0(c.bday)} · 뽑기 완료 {n0(c.drawDone)} (<b className={c.visit < SMALL ? "text-gray-300" : "text-gray-700"}>{pct(c.drawDone, c.visit)}</b>{c.visit < SMALL ? ", 표본 적음" : ""}) · 가입 {n0(c.signup)}
                {c.tags.length > 0 && <span className="block text-gray-400">{c.tags.map((t) => `${t.src.replace(/^(utm|web):/, "")} ${t.visit}`).join(" · ")}</span>}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-gray-400">진한 막대 = 그중 뽑기까지 끝낸 사람. 사람 수가 {SMALL}명보다 적으면 비율이 크게 흔들려요.</p>
      {silent.length > 0 && (
        <p data-testid="sns-silent" className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          아직 유입이 잡히지 않은 채널: {silent.map((c) => c.label).join(", ")}. 프로필·게시글 링크에 이름표(예: <code>?utm_source=insta_profile</code>)가 붙어 있는지 확인해 보세요. 이름표가 없으면 ‘직접 접속’으로 잡혀요. 링크는 아래 ‘홍보 링크 만들기’에서 만들 수 있어요.
        </p>
      )}
    </section>
  );
}

/** ① 요약 */
export function SummaryTab({ o, days, landing }: { o: Overview; days: number; landing: LandingFlow | null }) {
  const visit = o.funnel[0]?.n ?? 0;
  const worst = o.funnel.slice(1).reduce<{ i: number; drop: number } | null>((acc, s, idx) => {
    const prev = o.funnel[idx]?.n ?? 0;
    const drop = prev > 0 ? 1 - s.n / prev : 0;
    return !acc || drop > acc.drop ? { i: idx + 1, drop } : acc;
  }, null);
  const r = o.retention;
  return (
    <div className="space-y-4" data-testid="tab-summary">
      <StatusBanner o={o} />
      <SnsChannels o={o} days={days} />
      <section className={CARD} data-testid="today-glance">
        <h2 className={H2}>오늘 한눈에 <span className="text-[11px] font-normal text-gray-400">(오늘은 아직 진행 중이라 어제보다 적게 보일 수 있어 · 막대는 최근 14일, 진한 막대가 오늘)</span></h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Kpi testId="k-newvisit" t={o.trend.newVisitors} label="새 방문자" p={o.kpi.newVisitors} />
          <Kpi testId="k-signup" t={o.trend.signups} label="신규 가입" p={o.kpi.signups} />
          <Kpi testId="k-draw" t={o.trend.draws} label="뽑기 완료" p={o.kpi.draws} />
          <Kpi testId="k-chat" t={o.trend.chatQuestions} label="상담 질문" p={o.kpi.chatQuestions} />
          <Kpi testId="k-ai" t={o.trend.aiKrw} label="AI 비용(추정)" p={o.kpi.aiKrw} money invert />
          <Kpi testId="k-coin" t={o.trend.coinUsed} label="조약돌 사용" p={o.kpi.coinUsed} />
        </div>
        <p className="mt-2 text-[11px] text-gray-400">누적: 회원 {n0(o.totals.users)} · 뽑기 {n0(o.totals.drawsAll)} · 후기 {n0(o.totals.reviews)} (기간과 상관없는 전체 숫자)</p>
      </section>

      <section className={CARD} data-testid="alerts">
        <h2 className={H2}>이상 신호</h2>
        <ul className="mt-2 divide-y divide-hanok-line">
          {o.alerts.map((a, i) => (
            <li key={i} className="flex gap-2 py-2 text-[13px]">
              <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${a.level === "bad" ? "bg-red-500" : a.level === "warn" ? "bg-amber-500" : "bg-emerald-500"}`} />
              <span>
                <b className="text-gray-800">{a.title}</b>
                {a.note && <span className="block text-[11px] text-gray-500">{a.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={CARD} data-testid="core-funnel">
        <h2 className={H2}>핵심 흐름 <span className="text-[11px] font-normal text-gray-400">(최근 {days}일 · 사람 수 · 오른쪽 %는 바로 앞 단계 대비)</span></h2>
        <ul className="mt-3 space-y-2">
          {o.funnel.map((s, i) => {
            const prev = i === 0 ? s.n : o.funnel[i - 1].n;
            return (
              <li key={s.key} data-leak={worst && worst.drop > 0.3 && worst.i === i ? "true" : undefined} className="flex items-center gap-2 text-xs">
                <span className={`w-20 shrink-0 ${worst && worst.drop > 0.3 && worst.i === i ? "font-bold text-orange-700" : "text-gray-600"}`}>{s.label}</span>
                <span className="relative h-4 flex-1 overflow-hidden rounded-full bg-hanok-sand">
                  <span className={`absolute inset-y-0 left-0 rounded-full ${worst && worst.drop > 0.3 && worst.i === i ? "bg-orange-400" : "bg-hanok-amber/70"}`} style={{ width: `${visit > 0 ? Math.min(100, (s.n / visit) * 100) : 0}%` }} />
                </span>
                <span className={`w-20 shrink-0 text-right tabular-nums text-gray-800 ${s.n < SMALL && i > 0 ? "opacity-50" : ""}`}>
                  {n0(s.n)} {i > 0 && <span className="text-gray-400">({pct(s.n, prev)})</span>}
                </span>
              </li>
            );
          })}
        </ul>
        {visit > 0 && <p className="mt-2 text-[12px] text-gray-600" data-testid="funnel-overall">방문한 {n0(visit)}명 중 뽑기까지 끝낸 사람은 <b className="text-gray-800">{pct(o.funnel[o.funnel.length - 1]?.n ?? 0, visit)}</b></p>}
        {worst && worst.drop > 0.3 && (
          <p className="mt-2 text-[12px] font-bold text-orange-700">
            ▼ ‘{o.funnel[worst.i - 1].label}’ → ‘{o.funnel[worst.i].label}’에서 {Math.round(worst.drop * 100)}%가 빠져나가요 (가장 큰 구멍)
          </p>
        )}
        <p className="mt-2 text-[11px] text-gray-400">사람 수가 {SMALL}명보다 적은 단계는 비율이 크게 흔들려서 흐리게 보여요.</p>
      </section>

      <LandingFlowCard flow={landing} days={days} />

      <section className={CARD} data-testid="retention">
        <h2 className={H2}>다시 찾아오는 사람</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Stat testId="ret-d1" label="다음 날 다시 온 비율" value={pct(r.d1.n, r.d1.base)} sub={`새 방문자 ${n0(r.d1.base)}명 중 ${n0(r.d1.n)}명`} />
          <Stat testId="ret-d7" label="7일 안에 다시 온 비율" value={pct(r.d7.n, r.d7.base)} sub={`새 방문자 ${n0(r.d7.base)}명 중 ${n0(r.d7.n)}명`} />
          <Stat testId="ret-all" label={`최근 ${days}일 2번 이상 온 사람`} value={pct(r.returning, r.periodVisitors)} sub={`${n0(r.periodVisitors)}명 중 ${n0(r.returning)}명`} />
        </div>
        <p className="mt-2 text-[11px] text-gray-400">같은 브라우저 기준이에요(기기를 바꾸면 다른 사람으로 세요). 처음 온 지 하루·7일이 안 지난 사람은 계산에서 빠져요.</p>
      </section>

      <section className={CARD} data-testid="sources">
        <h2 className={H2}>경로 이름표별 상세</h2>
        {o.sources.length === 0 ? (
          <p className="mt-2 text-xs text-gray-400">아직 기록이 없어.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead><tr className="text-left text-gray-400"><th className="py-1 pr-2 font-normal">경로</th><th className="py-1 pr-2 text-right font-normal">방문</th><th className="py-1 pr-2 text-right font-normal">뽑기 완료</th><th className="py-1 text-right font-normal">전환</th></tr></thead>
              <tbody>
                {o.sources.map((s) => (
                  <tr key={s.src} className={`border-t border-hanok-line ${s.visit < SMALL ? "text-gray-400" : "text-gray-700"}`}>
                    <td className="py-1 pr-2 break-all">{s.src}</td><td className="py-1 pr-2 text-right">{n0(s.visit)}</td><td className="py-1 pr-2 text-right">{n0(s.drawDone)}</td><td className="py-1 text-right">{pct(s.drawDone, s.visit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {o.dailyVisitors.length > 0 && (
          <div className="mt-3">
            <Spark label="일별 방문자" rows={o.dailyVisitors.slice(-30).map((d) => ({ day: d.day, v: d.visitors }))} />
            <p className="text-[11px] text-gray-500">일별 방문자</p>
          </div>
        )}
      </section>

      <SignupStatsSection days={days} />

      <KakaoChannelStats days={days} />

      <MemberStatsSection />

      <details className={CARD} data-testid="funnel-more">
        <summary className="cursor-pointer text-sm font-bold text-gray-600">전체 행동 퍼널과 홍보 링크 만들기 (펼치기)</summary>
        <div className="mt-3"><FunnelSection days={days} /></div>
      </details>
    </div>
  );
}

/** ② 상담실 */
export function ChatTab({ o }: { o: Overview }) {
  const c = o.chat;
  const total = c.q + c.clarify + c.unable + c.risk;
  return (
    <div className="space-y-4" data-testid="tab-chat">
      <section className={CARD}>
        <h2 className={H2}>도란톡 건강도 <span className="text-[11px] font-normal text-gray-400">(최근 {o.days}일 · 관리자 제외)</span></h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Stat testId="chat-users" label="이용한 사람" value={n0(c.users)} />
          <Stat testId="chat-perUser" label="사람당 질문" value={c.users > 0 && c.hasStats ? (total / c.users).toFixed(1) : "-"} sub="답한 질문 전체 ÷ 이용한 사람" />
          <Stat testId="chat-coinbuy" label="조약돌로 질문 산 횟수" value={n0(c.coinBuys)} sub="무료 질문을 다 쓴 뒤" />
          <Stat testId="chat-total" label="답한 질문" value={c.hasStats ? n0(total) : "-"} />
        </div>
        <div className="mt-3" data-testid="chat-trend">
          <Spark label="일별 상담 질문" rows={o.trend.chatQuestions.series} />
          <p className="text-[11px] text-gray-500">일별 상담 질문 (최근 14일) · 최근 7일 {n0(o.trend.chatQuestions.week.today)}건 / 직전 7일 {n0(o.trend.chatQuestions.week.yesterday)}건</p>
        </div>
      </section>
      <section className={CARD} data-testid="chat-quality">
        <h2 className={H2}>답변 품질 신호</h2>
        {!c.hasStats ? (
          <p className="mt-2 text-xs text-gray-500">아직 기록이 없어. supabase/schema.sql 을 다시 Run 한 뒤부터 쌓여요. (되묻기·정확히 답할 수 없음·위기 표현 감지 숫자)</p>
        ) : (
          <>
          <Split testId="chat-split" parts={[{ label: "바로 답함", n: c.q, color: "bg-emerald-400" }, { label: "되묻기", n: c.clarify, color: "bg-sky-400" }, { label: "답할 수 없음", n: c.unable, color: "bg-amber-400" }, { label: "위기 표현", n: c.risk, color: "bg-red-500" }]} />
          <table className="mt-3 w-full text-xs">
            <thead><tr className="text-left text-gray-400"><th className="py-1 font-normal">지표</th><th className="py-1 text-right font-normal">건수</th><th className="py-1 text-right font-normal">비율</th><th className="py-1 text-right font-normal">상태</th></tr></thead>
            <tbody>
              <Rate label="되묻기(갈림길)" n={c.clarify} base={total} bad={0.2} />
              <Rate label="정확히 답할 수 없음" n={c.unable} base={total} bad={0.1} />
              <Rate label="위기 표현 감지" n={c.risk} base={total} bad={0.02} />
            </tbody>
          </table>
          </>
        )}
        <p className="mt-2 text-[11px] text-gray-400">질문 내용은 저장하지 않고 숫자만 세요. 비율은 답한 질문 전체 대비예요.</p>
      </section>
    </div>
  );
}

/** ③ 프리미엄·비용 */
export function PremiumTab({ o }: { o: Overview }) {
  const p = o.premium;
  const a = o.ai;
  return (
    <div className="space-y-4" data-testid="tab-premium">
      <PremiumReadStats days={o.days} />
      <section className={CARD} data-testid="premium-open">
        <h2 className={H2}>프리미엄 <span className="text-[11px] font-normal text-gray-400">(최근 {o.days}일 · 조약돌 19개 사용 기준, 관리자 제외)</span></h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Stat testId="prem-start" label="시작" value={n0(p.starts)} sub={`오늘 ${n0(p.todayStarts)}건`} />
          <Stat testId="prem-done" label="완료(되돌림 제외)" value={n0(p.done)} sub={pct(p.done, p.starts)} />
          <Stat testId="prem-refund" label="실패로 되돌림" value={n0(p.refunds)} sub={pct(p.refunds, p.starts)} />
          <Stat testId="prem-demo" label="체험 구매로 지급" value={`${n0(p.demoBuyCoins)}개`} sub="조약돌" />
        </div>
        <Split testId="prem-split" parts={[{ label: "완료", n: p.done, color: "bg-emerald-400" }, { label: "실패해 되돌림", n: p.refunds, color: "bg-red-400" }]} />
        <p className="mt-2 text-[11px] text-gray-400">책 1권당 AI 비용은 아직 따로 세지 않아요. 아래 AI 비용의 전체 흐름으로 가늠해 주세요.</p>
      </section>

      <section className={CARD} data-testid="ai-budget">
        <h2 className={H2}>AI 비용 흐름 <span className="text-[11px] font-normal text-gray-400">(최근 14일 · 추정)</span></h2>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-serifKr text-2xl font-black tabular-nums text-hanok-ink">오늘 {won(a.todayKrw)}</span>
          <span className="text-xs text-gray-500">14일 합계 {won(a.periodKrw)}</span>
        </div>
        {a.budgetKrw && (
          <div className="mt-2">
            <div className="h-2.5 overflow-hidden rounded-full bg-hanok-sand"><div className={`h-full rounded-full ${a.todayKrw >= a.budgetKrw ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${Math.min(100, (a.todayKrw / a.budgetKrw) * 100)}%` }} /></div>
            <p className="mt-1 text-[11px] text-gray-500">하루 알림 기준 {won(a.budgetKrw)} 대비 {pct(a.todayKrw, a.budgetKrw)}</p>
          </div>
        )}
        {!a.budgetKrw && <p className="mt-1 text-[11px] text-gray-400">하루 알림 기준을 정하려면 Vercel 환경변수 ADMIN_AI_BUDGET_KRW(원 단위 숫자)를 넣으세요. 넣으면 이상 신호와 막대로 비교해 줘요.</p>}
        <div className="mt-3"><Spark label="일별 AI 비용" rows={a.byDay.map((d) => ({ day: d.day, v: d.krw }))} /></div>
        {a.periodKrw > 0 && <p className="mt-1 text-[11px] text-gray-500" data-testid="ai-avg">하루 평균 {won(a.periodKrw / Math.max(1, a.byDay.length))} · 오늘은 평균의 {pct(a.todayKrw, a.periodKrw / Math.max(1, a.byDay.length))}</p>}
        {a.unknownPrice && <p className="mt-1 text-[11px] text-amber-600">단가를 모르는 모델이 있어 그 비용은 빠졌어.</p>}
      </section>

      <section className={CARD} data-testid="coin-flow">
        <h2 className={H2}>조약돌 흐름 <span className="text-[11px] font-normal text-gray-400">(최근 {o.days}일, 관리자 제외)</span></h2>
        {(p.coinsGranted > 0 || p.coinsUsed > 0) && (
          <div className="mt-3 space-y-1.5 text-xs" data-testid="coin-bars">
            {[{ l: "지급", v: p.coinsGranted, c: "bg-emerald-400" }, { l: "사용", v: p.coinsUsed, c: "bg-hanok-amber" }].map((r) => (
              <div key={r.l} className="flex items-center gap-2">
                <span className="w-8 shrink-0 text-gray-600">{r.l}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-hanok-sand"><span className={`block h-full rounded-full ${r.c}`} style={{ width: `${(r.v / Math.max(p.coinsGranted, p.coinsUsed, 1)) * 100}%` }} /></span>
                <span className="w-14 shrink-0 text-right tabular-nums text-gray-800">{n0(r.v)}개</span>
              </div>
            ))}
          </div>
        )}
        <table className="mt-2 w-full text-xs">
          <tbody>
            <tr className="border-t border-hanok-line"><td className="py-1.5 text-gray-700">지급(체험 구매·후기·초대 등)</td><td className="py-1.5 text-right tabular-nums">{n0(p.coinsGranted)}개</td></tr>
            <tr className="border-t border-hanok-line"><td className="py-1.5 text-gray-700">사용(뽑기·질문·프리미엄)</td><td className="py-1.5 text-right tabular-nums">{n0(p.coinsUsed)}개</td></tr>
            <tr className="border-t border-hanok-line"><td className="py-1.5 text-gray-700">사용 ÷ 지급</td><td className="py-1.5 text-right tabular-nums">{pct(p.coinsUsed, p.coinsGranted)}</td></tr>
          </tbody>
        </table>
      </section>

      <AiUsageSection />
    </div>
  );
}
