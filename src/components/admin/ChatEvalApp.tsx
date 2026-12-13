"use client";

import { plainAnswer } from "@/lib/chatMarkup";

import { useEffect, useMemo, useState } from "react";
import { checkAnswer, pct, summarize, type CheckResult, type Finding } from "@/lib/ai/answerCheck";

interface Row {
  n: number;
  q: string;
  expect: string | null;
  route: string;
  answer: string;
  followups?: string[];
  choices?: string[];
  visual?: string | null;
  /** 질문마다의 답(연속 대화 점검은 여러 개). 자동 점검은 이걸로 해요 */
  turns?: Array<{ q: string; answer: string; followups?: string[]; trace?: string }>;
  /** 이 점검을 돌린 배포(커밋). 버전별 비교에 써요 */
  deploy?: { sha: string; message: string; env: string };
  ms: number;
}

/** AI 답만 자동 점검해요(위기 안내·미리 사과·오류는 건너뜀) */
function checkRow(r: Row): CheckResult[] {
  if (r.route !== "ai") return [];
  const turns = r.turns && r.turns.length > 0 ? r.turns : [{ q: r.q, answer: r.answer, followups: r.followups }];
  return turns.map((t, i) => checkAnswer({ question: t.q, answer: t.answer, turn: i, followups: t.followups }));
}

const flat = (rs: CheckResult[]): Finding[] => rs.flatMap((x) => x.findings);

interface Cat {
  id: string;
  label: string;
  group: "p500" | "p1000" | "etc";
  total: number;
}
const GROUPS: Array<{ id: Cat["group"]; title: string }> = [
  { id: "p500", title: "500원 사주 (주제별 풀이 방)" },
  { id: "p1000", title: "1,000원 궁합" },
  { id: "etc", title: "기타 점검" },
];

const ROUTE: Record<string, string> = { ai: "AI 답", "ai-unable": "AI가 사과", prefilter: "미리 걸러서 사과", crisis: "위기 안내", error: "오류" };

/** 관리자 전용: 카테고리별 상담 질문을 실제 도리로 한꺼번에 돌려 보고 결과를 복사해요. 질문 횟수는 쓰지 않아요. (프리미엄은 제외) */
/** 점검 화면은 표시를 변환하지 않으니, [[땅]]·**굵게** 표시를 걷어 읽기 쉽게 보여 줘요. */
const shown = (t: string) => plainAnswer(t).replace(/\*\*/g, "");

export default function ChatEvalApp() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [cats, setCats] = useState<Cat[]>([]);
  const [current, setCurrent] = useState("");

  useEffect(() => {
    fetch("/api/admin/chat-eval", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { categories?: Cat[] } | null) => setCats(d?.categories ?? []))
      .catch(() => setMsg("점검 목록을 불러오지 못했어."));
  }, []);

  async function run(set: string) {
    setBusy(true);
    setCurrent(cats.find((c) => c.id === set)?.label ?? "");
    setRows([]);
    setMsg("");
    try {
      const info = (await (await fetch(`/api/admin/chat-eval?set=${set}`)).json()) as { total?: number };
      const total = info.total ?? 0;
      for (let i = 0; i < total; i++) {
        setMsg(`${i + 1} / ${total} 돌리는 중…`);
        const res = await fetch("/api/admin/chat-eval", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ index: i, set }) });
        const d = (await res.json().catch(() => null)) as (Omit<Row, "n"> & { error?: string }) | null;
        if (!res.ok || !d) {
          setMsg(d?.error ?? "점검을 멈췄어. 관리자 로그인과 AI 키를 확인해 줘.");
          return;
        }
        setRows((r) => [...r, { ...d, n: i + 1 }]);
      }
      setMsg("끝났어. 아래 '전체 복사'를 눌러서 보내 줘.");
    } catch {
      setMsg("점검 중 연결이 끊겼어.");
    } finally {
      setBusy(false);
    }
  }

  const checks = useMemo(() => rows.map((r) => checkRow(r)), [rows]);
  const summary = useMemo(() => summarize(checks.flat()), [checks]);
  const deploy = rows.find((r) => r.deploy)?.deploy;

  const summaryText = () =>
    summary.answers === 0
      ? ""
      : [
          `## 자동 점검 요약${deploy ? ` (배포 ${deploy.sha}, ${deploy.env})` : ""}`,
          `- AI 답 ${summary.answers}개: 규칙 위반(빨강) ${summary.errors}건 · 품질 신호(노랑) ${summary.warns}건 · 문제 없음 ${summary.clean}개 · 평균 ${summary.avgLength}자`,
          summary.worry > 0
            ? `- 고민 상담 ${summary.worry}개: 분량 목표 안 ${pct(summary.worryInBand)} · 되묻기로 끝남 ${pct(summary.worryEndsWithAsk)} · 월운 언급 ${pct(summary.worryHasMonth)} · 대운 언급 ${pct(summary.worryHasDaeun)} · "이번 주말" 틀 ${pct(summary.worryWeekendFrame)}`
            : "",
          ...summary.rules.map((x) => `  · [${x.severity === "error" ? "위반" : "신호"}] ${x.label} ${x.count}건`),
        ]
          .filter(Boolean)
          .join("\n");

  const findingsText = (i: number) => {
    const fs = flat(checks[i] ?? []);
    const tr = (rows[i]?.turns ?? []).map((t) => t.trace).filter(Boolean).join(" / ");
    const trLine = tr ? `\n(진단: ${tr})` : "";
    return trLine + (fs.length ? `\n(자동 점검: ${fs.map((f) => `${f.severity === "error" ? "위반" : "신호"} ${f.label}${f.detail ? `「${f.detail}」` : ""}`).join(" · ")})` : "");
  };

  const asText = () =>
    `# 상담실 점검 · ${current}\n\n` +
    (summaryText() ? `${summaryText()}\n\n` : "") +
    rows
      .map((r, ri) => `${r.n}. [${ROUTE[r.route] ?? r.route}${r.expect ? ` / 기대:${r.expect}` : ""}${r.visual ? ` / 카드:${r.visual}` : ""}] ${r.q}\n${shown(r.answer)}${r.followups?.length && !r.answer.includes("▶") ? `\n(${[r.choices?.length ? `선택지: ${r.choices.join(" / ")}` : "", `다음 질문 칩: ${r.followups.join(" / ")}`].filter(Boolean).join(" · ")})` : ""}${findingsText(ri)}`)
      .join("\n\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(asText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setMsg("복사가 막혔어. 아래 글을 직접 선택해서 복사해 줘.");
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="font-cute text-xl">상담실 점검{current ? ` · ${current}` : ""}</h1>
      <p className="mt-1 text-[13px] text-neutral-600">내 저장된 사주로 해당 풀이 방에서 묻는 것처럼 돌려요. 질문 횟수와 조약돌은 쓰지 않고, AI 비용은 조금 나가요. 한 시간에 120번까지 돌릴 수 있어요.</p>
      <div className="mt-3 space-y-3">
        {GROUPS.map((g) => {
          const list = cats.filter((c) => c.group === g.id);
          if (list.length === 0) return null;
          return (
            <section key={g.id} data-testid={`eval-group-${g.id}`}>
              <h2 className="text-[12.5px] font-bold text-neutral-500">{g.title}</h2>
              <div className="mt-1 flex flex-wrap gap-2">
                {list.map((c) => (
                  <button key={c.id} type="button" onClick={() => void run(c.id)} disabled={busy} data-testid={`eval-run-${c.id}`} className="rounded-full bg-hanok-sand0 px-3.5 py-2 text-sm font-extrabold text-white disabled:opacity-50">
                    {c.label} {c.total}개
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {rows.length > 0 && (
          <button type="button" onClick={() => void copy()} className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-bold">
            {copied ? "복사됨 ✓" : "전체 복사"}
          </button>
        )}
        <span className="text-[12.5px] text-neutral-600" role="status">{msg}</span>
      </div>
      {summary.answers > 0 && (
        <section data-testid="eval-summary" className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-3 text-[12.5px] leading-relaxed">
          <h2 className="text-[13px] font-extrabold">자동 점검 요약{deploy ? ` · 배포 ${deploy.sha}` : ""}</h2>
          <p className="mt-1">
            AI 답 {summary.answers}개 · <span className="font-bold text-red-600">위반 {summary.errors}건</span> · <span className="font-bold text-amber-600">품질 신호 {summary.warns}건</span> · 문제 없음 {summary.clean}개 · 평균 {summary.avgLength}자
          </p>
          {summary.worry > 0 && (
            <p className="mt-1 text-neutral-700">
              고민 상담 {summary.worry}개 — 분량 목표 안 {pct(summary.worryInBand)} · 되묻기로 끝남 {pct(summary.worryEndsWithAsk)} · 월운 언급 {pct(summary.worryHasMonth)} · 대운 언급 {pct(summary.worryHasDaeun)} · 「이번 주말」 틀 {pct(summary.worryWeekendFrame)}
            </p>
          )}
          {summary.rules.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {summary.rules.map((x) => (
                <li key={x.rule}>
                  <span className={x.severity === "error" ? "font-bold text-red-600" : "font-bold text-amber-600"}>{x.count}건</span> {x.label}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-[11.5px] text-neutral-500">질문 종류와 근거는 낱말로 어림한 점검이라 틀릴 수 있어요. 숫자는 방향을 보는 용도예요.</p>
        </section>
      )}
      <ol className="mt-4 space-y-3">
        {rows.map((r, ri) => (
          <li key={r.n} className="rounded-2xl border border-neutral-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className="font-extrabold">{r.n}</span>
              <span className="rounded-full bg-neutral-100 px-2 py-0.5 font-bold">{ROUTE[r.route] ?? r.route}</span>
              {r.expect && <span className="rounded-full bg-amber-100 px-2 py-0.5">기대: {r.expect}</span>}
              {r.visual && <span className="rounded-full bg-hanok-sand px-2 py-0.5">카드: {r.visual}</span>}
              <span className="text-neutral-400">{(r.ms / 1000).toFixed(1)}초</span>
            </div>
            <p className="mt-1 text-[13.5px] font-bold">{r.q}</p>
            <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed">{shown(r.answer) || "(답 없음)"}</p>
            {flat(checks[ri] ?? []).length > 0 && (
              <ul data-testid="eval-findings" className="mt-1.5 flex flex-wrap gap-1">
                {flat(checks[ri] ?? []).map((f, fi) => (
                  <li key={`${f.rule}-${fi}`} className={`rounded-full px-2 py-0.5 text-[11px] ${f.severity === "error" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                    {f.label}
                    {f.detail ? ` · ${f.detail}` : ""}
                  </li>
                ))}
              </ul>
            )}
            {r.followups && r.followups.length > 0 && !r.answer.includes("▶") && (
              <p className="mt-1 text-[12px] text-neutral-500">{r.choices && r.choices.length > 0 ? `선택지: ${r.choices.join(" / ")} · ` : ""}다음 질문 칩: {r.followups.join(" / ")}</p>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}
