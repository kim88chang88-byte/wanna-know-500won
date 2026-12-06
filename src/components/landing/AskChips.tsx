"use client";

import { fetchRetry } from "@/lib/fetchRetry";
import InlineProgress from "./InlineProgress";
import { useRef, useState } from "react";
import { askQuestionsFor } from "@/lib/ai/askQuestions";
import type { BirthInput } from "@/lib/saju/types";
import DoriIcon from "./DoriIcon";

/** 결과 아래 "도리에게 더 물어보기" 칩. 눌러 보면 그 사람 사주 근거로 짧게 답해요. */
export function AskChips({ input, luxe = false, topic, hideTitle = false }: { input: BirthInput; luxe?: boolean; topic?: string; /** 도리의 쪽지 안처럼 위에 같은 제목이 이미 있으면 제목을 빼 */ hideTitle?: boolean }) {
  const [active, setActive] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const inflight = useRef(false);

  async function ask(id: string) {
    setError(null);
    setActive(id);
    if (answers[id] || inflight.current) return;
    inflight.current = true;
    setLoading(id);
    try {
      const res = await fetchRetry("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...input, q: id, ...(topic === "study" ? { topic } : {}) }) });
      const data = (await res.json().catch(() => null)) as { answer?: string; error?: string } | null;
      if (!res.ok || !data?.answer) throw new Error(data?.error ?? "도리가 잠깐 물놀이하러 갔어. 다시 눌러 볼래?");
      const answer = data.answer;
      setAnswers((a) => ({ ...a, [id]: answer }));
      // 답이 왔으면 막대를 100% 로 채운 뒤 잠깐 보여 주고 답으로 바꿔요.
      setDone(true);
      await new Promise((r) => setTimeout(r, 450));
    } catch (e) {
      setError(e instanceof Error ? e.message : "답을 받지 못했어.");
    } finally {
      inflight.current = false;
      setDone(false);
      setLoading(null);
    }
  }

  const current = active ? answers[active] : null;
  return (
    <section data-testid="ask-chips" aria-label="도리에게 더 물어보기" className="mt-6">
      {!hideTitle && <p className={`text-sm font-bold ${luxe ? "text-[#fbf3de]" : "text-hanok-ink"}`}><DoriIcon small />도리에게 더 물어보기</p>}
      <p className={`mt-0.5 text-xs ${luxe ? "text-[#e8dfca]/70" : "text-hanok-muted"}`}>궁금한 걸 눌러 봐. 내 사주 근거로 짧게 답해줄게.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {askQuestionsFor(topic).map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => void ask(q.id)}
            disabled={loading !== null}
            aria-pressed={active === q.id}
            className={`px-3 py-1.5 rounded-full text-xs border transition ${
              luxe
                ? active === q.id
                  ? "bg-[#e6c887] border-[#e6c887] text-[#1b1824] font-bold"
                  : "border-[#e6c887]/40 text-[#efe7d3] hover:border-[#e6c887]"
                : active === q.id
                  ? "bg-hanok-sand0 border-hanok-amber text-white"
                  : "bg-hanok-cream border-hanok-line text-hanok-ink hover:bg-hanok-sand"
            } disabled:opacity-60`}
          >
            {q.label}
          </button>
        ))}
      </div>
      <div role="status" aria-live="polite" className="mt-3">
        {loading && <InlineProgress done={done} luxe={luxe} />}
        {!loading && current && <p data-testid="ask-answer" className={`p-4 rounded-2xl border text-sm leading-relaxed whitespace-pre-line ${luxe ? "bg-white/[0.04] border-[#e6c887]/25 text-[#f5efe0]" : "bg-hanok-sand/60 border-hanok-line/70 text-hanok-ink"}`}>{current}</p>}
        {!loading && error && <p className="p-3 rounded-2xl bg-hanok-sand border border-hanok-line text-xs text-hanok-brown">{error}</p>}
      </div>
    </section>
  );
}
