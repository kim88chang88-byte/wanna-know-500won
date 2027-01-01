"use client";

import { useEffect, useState } from "react";
import { srcPayRates, type MemberStats } from "@/lib/admin/memberStats";

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
/** 표본이 적을 때는 비율보다 건수가 먼저 보이게: "3/12명 (25%)" */
const ratio = (r: { base: number; n: number }) => (r.base > 0 ? `${r.n}/${r.base}명 (${Math.round((r.n / r.base) * 100)}%)` : "- (대상 없음)");
const SMALL = 30;

function Badge({ children, tone }: { children: string; tone: "member" | "anon" }) {
  return <span className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${tone === "member" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>{children}</span>;
}

/** 관리자 화면: 회원 기준 지표(로그인한 회원 집계). 익명 방문자 지표와 기준이 달라요. */
export default function MemberStatsSection() {
  const [s, setS] = useState<MemberStats | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [src, setSrc] = useState<ReturnType<typeof srcPayRates> | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/members", { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && j && j.activation && j.purchase) setS(j as MemberStats);
        else setErr(typeof j?.error === "string" ? j.error : "불러오지 못했어.");
      })
      .catch(() => alive && setErr("불러오지 못했어."));
    fetch("/api/admin/funnel?days=90", { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        if (alive && res.ok && Array.isArray(j?.rows)) setSrc(srcPayRates(j.rows, Array.isArray(j.pay) ? j.pay : []));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const a = s?.activation;
  const steps = a
    ? [
        { label: "가입", n: a.signups },
        { label: "생일 저장", n: a.profile },
        { label: "풀이·뽑기 1회+", n: a.draw },
        { label: "도란톡 첫 질문", n: a.chat },
      ]
    : [];

  return (
    <section className={CARD} data-testid="member-stats">
      <h2 className="mb-1 font-serifKr text-base font-bold text-hanok-ink">
        회원 기준 지표<Badge tone="member">회원 기준</Badge>
      </h2>
      <p className="mb-3 text-[11px] text-gray-400">
        로그인한 회원을 숫자로만 묶었어. 회원 번호·생년월일·대화 내용·결제한 사람은 나오지 않고 관리자 계정은 뺐어. 아래 "익명 방문자" 표시가 붙은 퍼널·재방문 숫자와는 기준이 달라서 서로 비교하지 마. 표본이 적을 땐 비율보다 건수(앞 숫자)를 먼저 봐.
      </p>
      {err && <p className="text-xs text-gray-500" data-testid="member-stats-error">{err}</p>}
      {!err && !s && <p className="text-xs text-gray-400">불러오는 중…</p>}
      {s && a && (
        <div className="space-y-6">
          <div data-testid="member-activation">
            <h3 className="mb-1 text-xs font-bold text-gray-600">1. 활성화 (최근 90일 가입자 {a.signups}명 중)</h3>
            <ul className="space-y-1">
              {steps.map((st, i) => (
                <li key={st.label} className="flex items-center gap-2 text-xs">
                  <span className="w-28 shrink-0 text-gray-600">{st.label}</span>
                  <span className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-hanok-sand">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-emerald-500/70" style={{ width: `${a.signups > 0 ? (st.n / a.signups) * 100 : 0}%` }} />
                  </span>
                  <span className="w-24 shrink-0 text-right tabular-nums text-gray-800">
                    {st.n}명 {i > 0 && a.signups > 0 && <span className="text-gray-400">({Math.round((st.n / a.signups) * 100)}%)</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-[10.5px] text-gray-400">"오늘의 한마디"는 회원 단위 기록이 없어서 풀이·뽑기 기록으로 대신했어. 각 단계는 앞 단계를 꼭 거친 사람만 센 게 아니야.</p>
          </div>

          <div data-testid="member-cohorts">
            <h3 className="mb-1 text-xs font-bold text-gray-600">2. 재방문 (가입 주별, 행동을 남긴 날 기준)</h3>
            {s.cohortTotal.members < SMALL && <p className="mb-1 text-[11px] text-amber-700">가입자가 {s.cohortTotal.members}명이라 비율은 참고만 해. 건수를 먼저 봐.</p>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-[11px] tabular-nums">
                <thead><tr className="text-left text-gray-500"><th className="py-1 pr-2">가입 주(월)</th><th className="pr-2">가입</th><th className="pr-2">D1</th><th className="pr-2">D7 안에</th><th>D30 안에</th></tr></thead>
                <tbody>
                  <tr className="border-t border-hanok-line font-bold"><td className="py-1 pr-2">전체</td><td className="pr-2">{s.cohortTotal.members}명</td><td className="pr-2">{ratio(s.cohortTotal.d1)}</td><td className="pr-2">{ratio(s.cohortTotal.d7)}</td><td>{ratio(s.cohortTotal.d30)}</td></tr>
                  {s.cohorts.map((c) => (
                    <tr key={c.week} className="border-t border-hanok-line/60"><td className="py-1 pr-2">{c.week.slice(5)}~</td><td className="pr-2">{c.members}명</td><td className="pr-2">{ratio(c.d1)}</td><td className="pr-2">{ratio(c.d7)}</td><td>{ratio(c.d30)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-[10.5px] text-gray-400">D1=가입 다음 날, D7·D30=가입 후 7일·30일 안에 한 번 이상. 기간이 아직 안 지난 사람은 계산에서 빼. 사이트를 열기만 한 날은 알 수 없어서 실제보다 낮게 나올 수 있어.</p>
            <p className="mt-1 text-xs text-gray-700" data-testid="member-weekly">
              주당 활동일: 최근 4주에 행동한 회원 {s.weekly.activeMembers}명, 평균 {s.weekly.avgDaysPerWeek ?? "-"}일
            </p>
          </div>

          <div data-testid="member-chat">
            <h3 className="mb-1 text-xs font-bold text-gray-600">3. 도란톡 (최근 4주)</h3>
            <table className="w-full text-xs tabular-nums">
              <tbody>
                <tr><td className="py-0.5 text-gray-600">질문한 회원</td><td className="text-right">{s.chat.users28}명</td></tr>
                <tr><td className="py-0.5 text-gray-600">같은 주에 2일 이상 질문</td><td className="text-right">{s.chat.twicePerWeek}/{s.chat.users28}명 {s.chat.users28 > 0 && <span className="text-gray-400">({Math.round((s.chat.twicePerWeek / s.chat.users28) * 100)}%)</span>}</td></tr>
                <tr><td className="py-0.5 text-gray-600">하루 무료를 다 쓴 날</td><td className="text-right">{s.chat.dailyExhausted}/{s.chat.dailyDays}일 {s.chat.dailyDays > 0 && <span className="text-gray-400">({Math.round((s.chat.dailyExhausted / s.chat.dailyDays) * 100)}%)</span>}</td></tr>
                <tr><td className="py-0.5 text-gray-600">한 번이라도 다 쓴 회원</td><td className="text-right">{s.chat.exhaustedAny}/{s.chat.users28}명</td></tr>
              </tbody>
            </table>
            <p className="mt-1 text-[10.5px] text-gray-400">질문한 날은 도란톡 기록(하루 방 날짜, 그 밖의 방은 마지막 질문 날짜)으로 셌어. 월 단위 방은 같은 달 여러 날이 한 날로 보일 수 있어 실제보다 적게 나와.</p>
          </div>

          <div data-testid="member-purchase">
            <h3 className="mb-1 text-xs font-bold text-gray-600">4. 구매 (실결제, 취소 제외)</h3>
            {s.purchase.payers < 10 && <p className="mb-1 text-[11px] text-amber-700">결제한 회원이 {s.purchase.payers}명뿐이라 비율은 의미가 작아. 건수를 먼저 봐.</p>}
            <table className="w-full text-xs tabular-nums">
              <tbody>
                <tr><td className="py-0.5 text-gray-600">첫 구매 전환 (가입자 중)</td><td className="text-right">{s.purchase.payers}/{s.purchase.members}명 {s.purchase.members > 0 && <span className="text-gray-400">({(Math.round((s.purchase.payers / s.purchase.members) * 1000) / 10).toString()}%)</span>}</td></tr>
                <tr><td className="py-0.5 text-gray-600">가입→첫 결제 걸린 날</td><td className="text-right">{s.purchase.daysToFirst.n > 0 ? `중앙값 ${s.purchase.daysToFirst.median}일 · 평균 ${s.purchase.daysToFirst.avg}일 (${s.purchase.daysToFirst.n}명)` : "- (결제 없음)"}</td></tr>
                <tr><td className="py-0.5 text-gray-600">재구매 30일 안</td><td className="text-right">{ratio(s.purchase.repurchase30)}</td></tr>
                <tr><td className="py-0.5 text-gray-600">재구매 60일 안</td><td className="text-right">{ratio(s.purchase.repurchase60)}</td></tr>
                <tr><td className="py-0.5 text-gray-600">객단가</td><td className="text-right">{s.purchase.avgOrder !== null ? `${won(s.purchase.avgOrder)} (${s.purchase.orders}건 · 합계 ${won(s.purchase.revenue)})` : "- (결제 없음)"}</td></tr>
              </tbody>
            </table>
            <p className="mt-1 text-[10.5px] text-gray-400">첫 결제 후 30·60일이 아직 안 지난 사람은 재구매 계산에서 뺐어.</p>
          </div>

          <div data-testid="member-src-pay">
            <h3 className="mb-1 text-xs font-bold text-gray-600">5. 유입 경로별 가입·결제<Badge tone="anon">익명 방문 기준</Badge></h3>
            <p className="mb-1 text-[11px] text-gray-400">최근 90일. 가입은 익명 방문 기록의 "신규 가입" 횟수, 결제는 주문에 붙은 경로 이름표야(경로 기록은 이 기능 배포 후 결제부터). 회원 단위가 아니야.</p>
            {src === null ? (
              <p className="text-xs text-gray-400">불러오는 중…</p>
            ) : src.length === 0 ? (
              <p className="text-xs text-gray-400">아직 가입·결제 기록이 없어.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[360px] text-[11px] tabular-nums">
                  <thead><tr className="text-left text-gray-500"><th className="py-1 pr-2">경로</th><th className="pr-2 text-right">가입</th><th className="pr-2 text-right">결제 건수</th><th className="pr-2 text-right">결제 금액</th><th className="text-right">가입당 결제</th></tr></thead>
                  <tbody>
                    {src.slice(0, 12).map((r) => (
                      <tr key={r.src} className="border-t border-hanok-line/60"><td className="max-w-[140px] truncate py-1 pr-2">{r.src}</td><td className="pr-2 text-right">{r.signup}</td><td className="pr-2 text-right">{r.orders}</td><td className="pr-2 text-right">{r.amount > 0 ? won(r.amount) : "-"}</td><td className="text-right">{r.rate === null ? "-" : `${r.orders}/${r.signup} (${r.rate}%)`}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
