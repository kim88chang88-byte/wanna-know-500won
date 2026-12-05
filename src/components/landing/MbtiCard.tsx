"use client";

import { fetchRetry } from "@/lib/fetchRetry";
import InlineProgress from "./InlineProgress";
import { useState } from "react";
import type { MbtiResult } from "@/lib/ai/mbti";
import { MBTI_TYPES } from "@/lib/ai/mbtiTypes";
import type { BirthInput } from "@/lib/saju/types";

const ROWS: Array<[keyof MbtiResult, string]> = [
  ["common", "🤝 둘이 같은 말을 해"],
  ["differ", "🔀 서로 다르게 말해"],
  ["strength", "✨ 둘 다 가리키는 강점"],
  ["caution", "❄️ 둘 다 살짝 알려주는 점"],
  ["tip", "🌱 이 조합 사용법"],
];

/** 사주 × MBTI 교차 카드. 두 체계가 같은 말을 하는 곳이 진짜 내 모습일 가능성이 높아요. */
export function MbtiCard({ input }: { input: BirthInput }) {
  const [open, setOpen] = useState(false);
  const [mbti, setMbti] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<{ mbti: string; result: MbtiResult } | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !mbti) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetchRetry("/api/mbti", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...input, mbti }) });
      const data = (await res.json().catch(() => null)) as { mbti?: string; result?: MbtiResult; error?: string } | null;
      if (!res.ok || !data?.result) throw new Error(data?.error ?? "도리가 잠깐 물놀이하러 갔어. 다시 눌러 볼래?");
      setOut({ mbti: data.mbti ?? mbti, result: data.result });
      // 답이 왔으면 막대를 100% 로 채운 뒤 잠깐 보여 주고 결과로 바꿔요.
      setDone(true);
      await new Promise((r) => setTimeout(r, 450));
    } catch (err) {
      setError(err instanceof Error ? err.message : "답을 받지 못했어.");
    } finally {
      setDone(false);
      setLoading(false);
    }
  }

  return (
    <section data-testid="mbti-card" aria-label="사주와 MBTI 교차" className="mt-3">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full text-left px-4 py-3 rounded-2xl bg-hanok-cream border border-hanok-line hover:bg-hanok-sand transition">
        <span className="text-sm font-bold text-hanok-ink">🧬 사주 × MBTI, 같이 보면?</span>
        <span className="block text-xs text-hanok-muted mt-0.5">두 가지가 같은 말을 하는 곳이 진짜 내 모습일지도 몰라.</span>
      </button>
      {open && (
        <form onSubmit={run} className="mt-2 p-4 rounded-2xl bg-hanok-sand/50 border border-hanok-line/70 space-y-3">
          <label className="block text-xs font-semibold text-hanok-text">
            내 MBTI
            <select value={mbti} onChange={(e) => setMbti(e.target.value)} className="mt-1 w-full rounded-xl border border-hanok-line bg-hanok-cream px-3 py-2 text-sm font-normal">
              <option value="">골라 줘</option>
              {MBTI_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <button type="submit" disabled={loading || !mbti} className="w-full py-2.5 rounded-xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-hanok-ink text-sm font-bold disabled:opacity-50">
            교차해서 보기
          </button>
          {loading && <InlineProgress label="도리가 두 지도를 겹쳐 보는 중이야" done={done} />}
        </form>
      )}
      <div role="status" aria-live="polite">
        {error && <p className="mt-2 p-3 rounded-2xl bg-hanok-sand border border-hanok-line text-xs text-hanok-brown">{error}</p>}
        {out && (
          <div data-testid="mbti-result" className="mt-3 p-4 rounded-2xl bg-hanok-cream border border-hanok-line/70 text-sm text-hanok-ink leading-relaxed space-y-2.5">
            <p className="font-bold text-hanok-ink">사주 × {out.mbti}</p>
            {ROWS.map(([k, label]) => (
              <p key={k}><span className="font-semibold">{label}</span><br />{out.result[k]}</p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
