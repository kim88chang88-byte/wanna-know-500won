"use client";

import { useState } from "react";
import { startTossPayment, tossErrorMessage } from "@/lib/tossClient";

/*
 * 토스페이먼츠 결제창 테스트 화면. 서버에서 TOSS_PAYMENTS_ENABLED=true 일 때만 보이고,
 * 테스트 키(test_ck_/test_sk_)를 쓰면 실제로 돈이 빠져나가지 않아요.
 */
type ProductId = "pack1" | "pack2" | "pack7" | "pack22";
const ITEMS: Array<{ id: ProductId; label: string; price: string }> = [
  { id: "pack1", label: "조약돌 1개", price: "500원" },
  { id: "pack2", label: "조약돌 2개", price: "1,000원" },
  { id: "pack7", label: "진주 1개 + 보너스 조약돌 1개", price: "3,000원" },
  { id: "pack22", label: "진주 3개 + 보너스 조약돌 4개", price: "9,000원" },
];

export default function TossCheckout() {
  const [busy, setBusy] = useState<ProductId | null>(null);
  const [msg, setMsg] = useState("");

  async function pay(product: ProductId) {
    setBusy(product);
    setMsg("");
    try {
      await startTossPayment(product);
    } catch (e) {
      console.error("[toss]", e);
      setMsg(tossErrorMessage(e));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-hanok-warn-line bg-hanok-warn-bg px-3 py-2 text-xs font-bold leading-relaxed text-hanok-warn">🧪 결제 연동 테스트 화면이에요. 테스트 키를 쓰면 실제로 결제되지 않아요.</p>
      {ITEMS.map((it) => (
        <button key={it.id} type="button" disabled={busy !== null} onClick={() => pay(it.id)} className="w-full rounded-2xl border border-hanok-line bg-white px-4 py-3 text-left font-bold text-hanok-text disabled:opacity-50">
          <span>{it.label}</span> <span className="float-right text-hanok-brown">{busy === it.id ? "여는 중…" : it.price}</span>
        </button>
      ))}
      {msg && <p role="alert" className="text-sm font-bold text-hanok-err">{msg}</p>}
    </div>
  );
}
