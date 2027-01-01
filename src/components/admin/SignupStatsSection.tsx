"use client";

import { useEffect, useState } from "react";
import { AGE_BANDS, type SignupStats } from "@/lib/admin/signupStats";

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";
const pct = (n: number, base: number) => (base > 0 ? `${Math.round((n / base) * 100)}%` : "-");
const DAILY_TOP = 14;

/** 관리자 화면: 신규 가입자 — 일별 수, 성별 비율, 나이대 분포. (집계만 보여 줘요) */
export default function SignupStatsSection({ days }: { days: number }) {
  const [s, setS] = useState<SignupStats | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let alive = true;
    setS(null);
    setErr(null);
    fetch(`/api/admin/signups?days=${days}`, { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && j && Array.isArray(j.daily) && j.gender && j.age) setS(j as SignupStats);
        else setErr(typeof j?.error === "string" ? j.error : "불러오지 못했어.");
      })
      .catch(() => alive && setErr("불러오지 못했어."));
    return () => {
      alive = false;
    };
  }, [days]);

  const daily = s ? [...s.daily].reverse() : []; // 최근 날짜가 위로
  const shown = showAll ? daily : daily.slice(0, DAILY_TOP);
  const maxDay = Math.max(1, ...daily.map((d) => d.n));
  const maxAge = s ? Math.max(1, ...AGE_BANDS.map((b) => s.age[b])) : 1;

  return (
    <section className={CARD} data-testid="signup-stats">
      <h2 className="font-serifKr font-bold text-base text-hanok-ink mb-1">신규 가입자 (최근 {days}일)</h2>
      <p className="text-[11px] text-gray-400 mb-3">숫자로 묶은 집계만 보여 줘. 이름·회원 번호·생년월일은 나오지 않아. 관리자 계정은 뺐어.</p>
      {err && <p className="text-xs text-gray-500" data-testid="signup-stats-error">{err}</p>}
      {!err && !s && <p className="text-xs text-gray-400">불러오는 중…</p>}
      {s && (
        <div className="space-y-5">
          <div>
            <div className="font-serifKr text-2xl font-black text-hanok-ink tabular-nums" data-testid="signup-total">{s.total.toLocaleString("ko-KR")}명</div>
            <div className="text-[11px] text-gray-500">기간 안에 새로 가입한 사람</div>
          </div>

          <div data-testid="signup-daily">
            <h3 className="mb-1 text-xs font-bold text-gray-600">일별 신규 가입자</h3>
            <ul className="space-y-0.5">
              {shown.map((d) => (
                <li key={d.day} className="flex items-center gap-2 text-[11px]">
                  <span className="w-12 shrink-0 tabular-nums text-gray-400">{d.day.slice(5)}</span>
                  <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-hanok-sand">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-hanok-amber/80" style={{ width: `${(d.n / maxDay) * 100}%` }} />
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums text-gray-700">{d.n}</span>
                </li>
              ))}
            </ul>
            {daily.length > DAILY_TOP && (
              <button type="button" data-testid="signup-daily-toggle" onClick={() => setShowAll((v) => !v)} className="mt-2 text-xs font-bold text-hanok-brown underline">
                {showAll ? `최근 ${DAILY_TOP}일만 보기` : `전체 보기 (${daily.length}일)`}
              </button>
            )}
          </div>

          <div data-testid="signup-gender">
            <h3 className="mb-1 text-xs font-bold text-gray-600">성별 비율</h3>
            <p className="mb-1.5 text-[11px] text-gray-400">프로필(생일·성별)을 저장하는 데 동의한 가입자 기준이야. 동의하지 않았거나 아직 저장 안 한 사람은 "프로필 없음"으로 따로 셌어.</p>
            {s.withProfile > 0 ? (
              <div className="mb-1 flex h-4 w-full overflow-hidden rounded-full bg-hanok-sand" role="img" aria-label={`여성 ${s.gender.female}명, 남성 ${s.gender.male}명`}>
                <span className="h-full bg-hanok-amber" style={{ width: `${(s.gender.female / s.withProfile) * 100}%` }} />
                <span className="h-full bg-hanok-brown/70" style={{ width: `${(s.gender.male / s.withProfile) * 100}%` }} />
              </div>
            ) : (
              <p className="mb-1 text-xs text-gray-400">아직 프로필을 저장한 가입자가 없어.</p>
            )}
            <table className="w-full text-xs tabular-nums">
              <tbody>
                <tr><td className="py-0.5 text-gray-600">여성</td><td className="py-0.5 text-right">{s.gender.female}명</td><td className="w-14 py-0.5 text-right text-gray-400">{pct(s.gender.female, s.withProfile)}</td></tr>
                <tr><td className="py-0.5 text-gray-600">남성</td><td className="py-0.5 text-right">{s.gender.male}명</td><td className="w-14 py-0.5 text-right text-gray-400">{pct(s.gender.male, s.withProfile)}</td></tr>
                <tr className="border-t border-hanok-line"><td className="py-0.5 text-gray-600">프로필 없음</td><td className="py-0.5 text-right">{s.gender.none}명</td><td className="w-14 py-0.5 text-right text-gray-400">{pct(s.gender.none, s.total)}</td></tr>
              </tbody>
            </table>
            <p className="mt-0.5 text-[10px] text-gray-400">여성·남성 비율은 프로필 저장자 기준, 프로필 없음 비율은 전체 신규 가입자 기준이야.</p>
          </div>

          <div data-testid="signup-age">
            <h3 className="mb-1 text-xs font-bold text-gray-600">나이대 분포</h3>
            <p className="mb-1.5 text-[11px] text-gray-400">프로필에 저장한 태어난 해 기준이야. (올해 − 태어난 해) 프로필이 없으면 "미상"이야.</p>
            <ul className="space-y-0.5">
              {AGE_BANDS.map((b) => (
                <li key={b} className="flex items-center gap-2 text-[11px]">
                  <span className="w-10 shrink-0 text-gray-600">{b}</span>
                  <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-hanok-sand">
                    <span className={`absolute inset-y-0 left-0 rounded-full ${b === "미상" ? "bg-gray-300" : "bg-hanok-amber/80"}`} style={{ width: `${(s.age[b] / maxAge) * 100}%` }} />
                  </span>
                  <span className="w-20 shrink-0 text-right tabular-nums text-gray-700">{s.age[b]}명 <span className="text-gray-400">({pct(s.age[b], s.total)})</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
