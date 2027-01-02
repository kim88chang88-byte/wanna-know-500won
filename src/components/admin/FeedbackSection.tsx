"use client";

import { useCallback, useEffect, useState } from "react";
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, categoryLabel, statusLabel } from "@/lib/feedback";

interface Item {
  id: number;
  category: string;
  text: string;
  member: string;
  contact: string | null;
  path: string | null;
  device: string | null;
  status: string;
  at: string;
}

const CARD = "rounded-2xl bg-white border border-hanok-line p-4 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]";

/** 관리자: 제안·민원 목록. 새 글 수, 종류 거르기, 상태 바꾸기. 결제·환불은 눈에 띄게 표시해요. */
export default function FeedbackSection() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [newCount, setNewCount] = useState(0);
  const [cat, setCat] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/feedback${cat ? `?category=${cat}` : ""}`, { cache: "no-store" });
      const j = (await res.json().catch(() => null)) as { items?: Item[]; newCount?: number; error?: string } | null;
      if (!res.ok || !j?.items) {
        setErr(j?.error ?? "불러오지 못했어.");
        return;
      }
      setErr("");
      setItems(j.items);
      setNewCount(j.newCount ?? 0);
    } catch {
      setErr("불러오지 못했어.");
    }
  }, [cat]);
  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (id: number, status: string) => {
    const res = await fetch("/api/admin/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    if (res.ok) void load();
  };

  return (
    <section className={CARD} data-testid="feedback-section">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-serifKr text-base font-bold text-hanok-ink">제안·민원</h2>
        {newCount > 0 && <span data-testid="feedback-new-badge" className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">새 글 {newCount}</span>}
        <select aria-label="종류 거르기" value={cat} onChange={(e) => setCat(e.target.value)} className="ml-auto rounded-lg border border-hanok-line px-2 py-1 text-xs">
          <option value="">전체</option>
          {FEEDBACK_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>
      {err && <p role="alert" className="text-xs text-red-600">{err}</p>}
      {items && items.length === 0 && !err && <p className="text-xs text-gray-400">아직 받은 글이 없어.</p>}
      <ul className="divide-y divide-hanok-line">
        {items?.map((it) => (
          <li key={it.id} data-testid="feedback-item" data-category={it.category} data-status={it.status} className={`py-2.5 text-xs ${it.category === "payment" ? "-mx-2 rounded-lg bg-red-50 px-2" : ""}`}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-gray-500">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${it.category === "payment" ? "bg-red-600 text-white" : "bg-hanok-line/60 text-hanok-ink"}`}>{categoryLabel(it.category)}</span>
              <span className={it.status === "new" ? "font-bold text-red-600" : ""}>{statusLabel(it.status)}</span>
              <span>{new Date(it.at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</span>
              <span>{it.member}</span>
              {it.path && <span>{it.path}</span>}
            </div>
            <p className="mt-1 whitespace-pre-wrap break-words text-[13px] text-gray-800">{it.text}</p>
            {it.contact && <p className="mt-1 text-[11px] text-gray-600">연락처: {it.contact}</p>}
            {it.device && <p className="mt-0.5 truncate text-[10px] text-gray-400" title={it.device}>{it.device}</p>}
            <div className="mt-1.5 flex gap-1.5">
              {FEEDBACK_STATUSES.map((s) => (
                <button key={s.id} type="button" data-testid={`feedback-status-${s.id}`} disabled={it.status === s.id} onClick={() => void setStatus(it.id, s.id)} className="rounded-full border border-hanok-line px-2.5 py-1 text-[11px] font-bold disabled:bg-hanok-brown disabled:text-white">
                  {s.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-gray-400">연락처·글에 개인정보가 있을 수 있어. 외부에 공유하지 마.</p>
    </section>
  );
}
