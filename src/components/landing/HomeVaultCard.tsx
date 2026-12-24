"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";
import { agoLabel } from "@/lib/vaultFolders";

interface Item {
  title: string;
  created_at: string;
}

/** 홈에서 지난 풀이로 다시 들어가는 길. 저장한 풀이가 있는 회원에게만 보여요. */
export default function HomeVaultCard() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/vault", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { items?: Item[] } | null) => {
        if (alive && Array.isArray(d?.items)) setItems(d.items);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // 목록은 최신순이에요
  const last = items[0];
  if (!last) return null;
  return (
    <Link
      href="/vault"
      data-testid="home-vault"
      onClick={() => track("home_vault")}
      className="mb-4 flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-hanok-line bg-hanok-cream px-4 py-3 active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="block text-[11.5px] font-bold text-hanok-muted">지난 풀이 {items.length}개 · 마지막은 {agoLabel(last.created_at)}</span>
        <span className="block truncate text-[14px] font-bold text-hanok-ink">{last.title}</span>
      </span>
      <span className="shrink-0 text-[13px] font-bold text-hanok-brown">다시 보기 ›</span>
    </Link>
  );
}
