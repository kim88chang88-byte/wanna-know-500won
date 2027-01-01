"use client";

import { useState } from "react";
import { startTossPayment, tossErrorMessage } from "@/lib/tossClient";
import { payKeyBlocked } from "@/lib/payMode";
import { TRIAL_PERIOD } from "@/lib/trialNotice";

/*
 * 토스페이먼츠 결제창 화면. 서버에서 TOSS_PAYMENTS_ENABLED=true 일 때만 보여요.
 * 체험 기간(TRIAL_PERIOD)에는 테스트 키 안내를 함께 보여 주고, 정식 오픈 뒤에는 사라져요.
 */
type ProductId = "pack1" | "pack2" | "pack7" | "pack22";
const ITEMS: Array<{ id: ProductId; label: string; price: string }> = [
  { id: "pack1", label: "조약돌 1개", price: "500원" },
  { id: "pack2", label: "조약돌 2개", price: "1,000원" },
  { id: "pack7", label: "조약돌 7개 · 진주 1개 + 보너스 1개", price: "3,000원" },
  { id: "pack22", label: "조약돌 22개 · 진주 3개 + 보너스 4개", price: "9,000원" },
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
      {TRIAL_PERIOD && <p className="rounded-xl border border-hanok-warn-line bg-hanok-warn-bg px-3 py-2 text-xs font-bold leading-relaxed text-hanok-warn">🧪 결제 연동 테스트 화면이에요. 테스트 키를 쓰면 실제로 결제되지 않아요.</p>}
      {payKeyBlocked() && <p role="alert" className="rounded-xl border border-hanok-warn-line bg-hanok-warn-bg px-3 py-2 text-xs font-bold leading-relaxed text-hanok-warn">결제를 준비 중이에요. 잠시 뒤에 다시 시도해 주세요.</p>}
      {ITEMS.map((it) => (
        <button key={it.id} type="button" disabled={busy !== null || payKeyBlocked()} onClick={() => pay(it.id)} className="w-full rounded-2xl border border-hanok-line bg-white px-4 py-3 text-left font-bold text-hanok-text disabled:opacity-50">
          <span>{it.price} <span className="text-xs font-semibold text-hanok-muted">({it.label})</span></span> <span className="float-right text-hanok-brown">{busy === it.id ? "여는 중…" : "선택"}</span>
        </button>
      ))}
      <p data-testid="toss-refund-note" className="px-1 text-center text-[12px] text-hanok-muted">
        결제 전에 <a href="/refund" target="_blank" rel="noreferrer" className="font-bold underline">환불 안내</a>를 확인해 줘.
      </p>
      {msg && <p role="alert" className="text-sm font-bold text-hanok-err">{msg}</p>}
    </div>
  );
}
