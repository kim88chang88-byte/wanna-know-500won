"use client";

import { useEffect, useState } from "react";
import { kakaoBySrc, kakaoRates, type KakaoSrcRow } from "@/lib/admin/kakaoStats";

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";

/** 관리자: 카카오 채널 카드를 본 사람 → 버튼을 누른 사람 (익명 방문자 기준, 실제 친구 추가 아님) */
export default function KakaoChannelStats({ days }: { days: number }) {
  const [data, setData] = useState<ReturnType<typeof kakaoRates> | null>(null);
  const [srcs, setSrcs] = useState<KakaoSrcRow[]>([]);
  useEffect(() => {
    let alive = true;
    setData(null);
    fetch(`/api/admin/funnel?days=${days}`, { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json().catch(() => null);
        if (alive && res.ok && Array.isArray(j?.rows)) {
          setData(kakaoRates(j.rows));
          setSrcs(kakaoBySrc(j.rows));
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [days]);
  if (!data) return null;
  const rows = [...data.places, data.total];
  return (
    <section className={CARD} data-testid="kakao-stats">
      <h2 className="mb-1 font-serifKr text-base font-bold text-hanok-ink">
        카카오 채널 누름 (최근 {days}일)
        <span className="ml-1.5 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-[10px] font-bold text-gray-600">익명 방문자 기준</span>
      </h2>
      <p className="mb-2 text-[11px] text-gray-400">버튼을 누른 사람 수야. 실제 친구 추가 수가 아니라서, 카카오 채널 관리자센터의 친구 수 추이와 나란히 봐. 건수를 먼저 봐.</p>
      <table className="w-full text-xs tabular-nums">
        <thead><tr className="text-left text-gray-500"><th className="py-1">자리</th><th className="text-right">본 사람</th><th className="text-right">누른 사람</th><th className="text-right">누른 비율</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.place} className="border-t border-hanok-line/60">
              <td className="py-1">{r.place}</td>
              <td className="text-right">{r.views > 0 || r.place !== "메뉴 버튼" ? r.views : "-"}</td>
              <td className="text-right">{r.clicks}</td>
              <td className="text-right">{r.rate === null ? "-" : `${r.clicks}/${r.views} (${r.rate}%)`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {srcs.length > 0 && (
        <table className="mt-3 w-full text-xs tabular-nums" data-testid="kakao-by-src">
          <thead><tr className="text-left text-gray-500"><th className="py-1">유입 경로</th><th className="text-right">본 사람</th><th className="text-right">누른 사람</th><th className="text-right">누른 비율</th></tr></thead>
          <tbody>
            {srcs.map((r) => (
              <tr key={r.src} className="border-t border-hanok-line/60">
                <td className="py-1">{r.src}</td><td className="text-right">{r.views}</td><td className="text-right">{r.clicks}</td>
                <td className="text-right">{r.rate === null ? "-" : `${r.clicks}/${r.views} (${r.rate}%)`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
