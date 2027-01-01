"use client";

import { useEffect, useState } from "react";
import { DWELL_LABELS, type ReadSummary } from "@/lib/premiumRead";

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";

/** 관리자: 프리미엄 사주서가 어느 쪽에서 얼마나 읽히는지 (익명 건수. 사람 수가 아니에요) */
export default function PremiumReadStats({ days }: { days: number }) {
  const [s, setS] = useState<ReadSummary | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setS(null);
    setMsg(null);
    fetch(`/api/admin/premium-read?days=${days}`, { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        if (!alive) return;
        if (res.ok && j?.summary) setS(j.summary as ReadSummary);
        else setMsg(typeof j?.error === "string" ? j.error : "읽지 못했어.");
      })
      .catch(() => alive && setMsg("읽지 못했어."));
    return () => {
      alive = false;
    };
  }, [days]);
  return (
    <section className={CARD} data-testid="premium-read-stats">
      <h2 className="mb-1 font-serifKr text-base font-bold text-hanok-ink">
        사주서 읽기 (최근 {days}일)
        <span className="ml-1.5 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-[10px] font-bold text-gray-600">익명 건수</span>
      </h2>
      <p className="mb-2 text-[11px] text-gray-400">사람 수가 아니라 읽힌 건수야. 같은 사람이 여러 번 읽으면 여러 건이고, 건수가 적을 땐 비율보다 건수를 먼저 봐. 관리자 방문은 빠져 있어.</p>
      {msg && <p className="text-xs text-gray-500">{msg}</p>}
      {s && (
        <>
          <p className="text-sm text-gray-700" data-testid="premium-read-totals">
            열어 본 건수 {s.opens} · 이어 읽기 {s.resumes} · 끝까지 {s.completes}
            {s.completeRate !== null ? ` (열어 본 건수 대비 ${s.completeRate}%)` : ""}
          </p>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-left text-gray-500">
                  <th className="py-1">쪽</th><th className="text-right">열람</th><th className="text-right">25%</th><th className="text-right">50%</th><th className="text-right">75%</th><th className="text-right">100%</th>
                  <th className="text-right">오래 머문 구간</th>
                </tr>
              </thead>
              <tbody>
                {s.chapters.filter((c) => c.views > 0).map((c) => {
                  const top = c.dwell.reduce((bi, v, i, a) => (v > a[bi] ? i : bi), 0);
                  const any = c.dwell.some((v) => v > 0);
                  return (
                    <tr key={c.chapter} className="border-t border-hanok-line/60">
                      <td className="py-1">{c.chapter}</td><td className="text-right">{c.views}</td>
                      <td className="text-right">{c.scroll[25]}</td><td className="text-right">{c.scroll[50]}</td><td className="text-right">{c.scroll[75]}</td><td className="text-right">{c.scroll[100]}</td>
                      <td className="text-right">{any ? DWELL_LABELS[top + 1] : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {s.chapters.every((c) => c.views === 0) && <p className="py-2 text-xs text-gray-500">아직 읽기 기록이 없어.</p>}
          </div>
        </>
      )}
    </section>
  );
}
