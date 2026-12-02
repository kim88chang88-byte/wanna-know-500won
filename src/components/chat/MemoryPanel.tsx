"use client";

import { useEffect, useState } from "react";
import { MEMORY_KEEP_DAYS } from "@/lib/chatMemoryConfig";
import type { MemItem } from "@/lib/ai/chatMemory";

/** 상담실 목록 위: 도리가 다른 방에서 기억해 둔 큰 일. 이용자가 보고 하나씩·전부 지울 수 있어요. */
export default function MemoryPanel() {
  const [items, setItems] = useState<MemItem[] | null>(null);
  const [open, setOpen] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/chat/memory", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ items?: MemItem[] }>) : null))
      .then((d) => alive && setItems(Array.isArray(d?.items) ? d!.items! : []))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);

  async function remove(body: { id?: string; all?: boolean }) {
    setErr(null);
    try {
      const res = await fetch("/api/chat/memory", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = (await res.json().catch(() => null)) as { items?: MemItem[]; error?: string } | null;
      if (!res.ok) throw new Error(d?.error ?? "지우지 못했어.");
      setItems(d?.items ?? []);
      setConfirmAll(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "지우지 못했어.");
    }
  }

  if (!items || items.length === 0) return null;
  return (
    <section data-testid="memory-panel" className="mx-3 mt-3 rounded-2xl border border-brand-100 bg-white/80 px-3.5 py-2.5 text-[12.5px] text-gray-700">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between font-bold text-brand-600">
        <span>🧠 도리가 기억하는 것 {items.length}개</span>
        <span aria-hidden="true">{open ? "접기" : "보기"}</span>
      </button>
      {open && (
        <div className="mt-2 grid gap-2">
          <p className="leading-relaxed text-[#8a7fa8]">다른 방에서 네가 직접 말한 큰 일만 짧게 적어 두고, 다른 방 상담에서 마음을 헤아리는 데 써. {MEMORY_KEEP_DAYS}일이 지나면 저절로 지워지고, 언제든 지울 수 있어.</p>
          <ul className="grid gap-1.5">
            {items.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-2 rounded-xl bg-brand-50 px-2.5 py-1.5">
                <span className="min-w-0 break-words">
                  {m.text}
                  <span className="ml-1 text-[11px] text-[#9a8fb8]">· {m.src}</span>
                </span>
                <button type="button" aria-label={`"${m.text}" 지우기`} onClick={() => void remove({ id: m.id })} className="shrink-0 rounded-full px-2 py-0.5 text-[11px] text-[#9a8fb8] active:scale-95">
                  지우기
                </button>
              </li>
            ))}
          </ul>
          {confirmAll ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => void remove({ all: true })} className="rounded-full bg-red-500 px-3 py-1 text-[12px] font-bold text-white active:scale-95">
                전부 지우기
              </button>
              <button type="button" onClick={() => setConfirmAll(false)} className="text-[12px] text-[#8a7fa8]">
                취소
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmAll(true)} className="justify-self-start text-[12px] text-[#8a7fa8] underline">
              모두 지우기
            </button>
          )}
          {err && <p role="alert" className="text-red-600">{err}</p>}
        </div>
      )}
    </section>
  );
}
