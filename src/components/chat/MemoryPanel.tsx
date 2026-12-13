"use client";

import { useCallback, useEffect, useState } from "react";
import { MEMORY_KEEP_DAYS } from "@/lib/chatMemoryConfig";
import type { MemItem } from "@/lib/ai/chatMemory";

async function loadMemory(): Promise<MemItem[]> {
  try {
    const r = await fetch("/api/chat/memory", { cache: "no-store" });
    if (!r.ok) return [];
    const d = (await r.json()) as { items?: MemItem[] };
    return Array.isArray(d.items) ? d.items : [];
  } catch {
    return [];
  }
}

/** "도리가 기억하는 것" 보기·지우기 창. 상담실 목록 맨 아래 링크와 방 안 메뉴에서 열려요. */
export function MemorySheet({ onClose, onChange }: { onClose: () => void; onChange?: (n: number) => void }) {
  const [items, setItems] = useState<MemItem[] | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void loadMemory().then((l) => alive && setItems(l));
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
      onChange?.(d?.items?.length ?? 0);
      setConfirmAll(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "지우지 못했어.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label="도리가 기억하는 것" onClick={onClose}>
      <section data-testid="memory-panel" className="max-h-[80dvh] w-full max-w-[34rem] overflow-y-auto rounded-t-3xl bg-hanok-cream px-4 pb-6 pt-4 text-[12.5px] text-hanok-text sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <b className="text-[14px] text-hanok-brown">🧠 도리가 기억하는 것</b>
          <button type="button" onClick={onClose} className="rounded-full px-2 py-1 text-[12px] text-hanok-muted">
            닫기
          </button>
        </div>
        <p className="mt-1 leading-relaxed text-hanok-muted">다른 방에서 네가 직접 말한 큰 일만 짧게 적어 두고, 다른 방 상담에서 마음을 헤아리는 데 써. {MEMORY_KEEP_DAYS}일이 지나면 저절로 지워지고, 언제든 지울 수 있어.</p>
        {items === null ? (
          <p className="mt-3 text-hanok-muted">불러오는 중…</p>
        ) : items.length === 0 ? (
          <p className="mt-3 text-hanok-muted">아직 기억해 둔 게 없어.</p>
        ) : (
          <div className="mt-3 grid gap-2">
            <ul className="grid gap-1.5">
              {items.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2 rounded-xl bg-hanok-sand px-2.5 py-1.5">
                  <span className="min-w-0 break-words">
                    {m.text}
                    <span className="ml-1 text-[11px] text-hanok-muted">· {m.src}</span>
                  </span>
                  <button type="button" aria-label={`"${m.text}" 지우기`} onClick={() => void remove({ id: m.id })} className="shrink-0 rounded-full px-2 py-0.5 text-[11px] text-hanok-muted active:scale-95">
                    지우기
                  </button>
                </li>
              ))}
            </ul>
            {confirmAll ? (
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => void remove({ all: true })} className="rounded-full bg-hanok-err px-3 py-1 text-[12px] font-bold text-white active:scale-95">
                  전부 지우기
                </button>
                <button type="button" onClick={() => setConfirmAll(false)} className="text-[12px] text-hanok-muted">
                  취소
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmAll(true)} className="justify-self-start text-[12px] text-hanok-muted underline">
                모두 지우기
              </button>
            )}
          </div>
        )}
        {err && (
          <p role="alert" className="mt-2 text-hanok-err">
            {err}
          </p>
        )}
      </section>
    </div>
  );
}

/** 상담실 목록 맨 아래의 작은 안내 + 링크. 기억해 둔 게 있을 때만 보여요. */
export default function MemoryFooter() {
  const [n, setN] = useState(0);
  const [open, setOpen] = useState(false);
  const refresh = useCallback(() => void loadMemory().then((l) => setN(l.length)), []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  if (n === 0 && !open) return null;
  return (
    <>
      <p data-testid="memory-footer" className="mx-4 mb-6 mt-2 text-center text-[11.5px] leading-snug text-hanok-muted">
        도리가 다른 방에서 한 큰 일을 기억해 상담에 써요 ·{" "}
        <button type="button" onClick={() => setOpen(true)} className="font-bold text-hanok-brown underline">
          기억 보기 {n}개
        </button>
      </p>
      {open && (
        <MemorySheet
          onClose={() => setOpen(false)}
          onChange={(c) => setN(c)}
        />
      )}
    </>
  );
}
