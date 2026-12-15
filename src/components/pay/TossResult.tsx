"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { readReturnPath } from "@/lib/tossClient";

/** 결제창에서 돌아온 뒤 서버에 승인을 요청하고 결과를 보여줘요. (성공·실패 주소가 모두 이 컴포넌트를 써요) */
export default function TossResult({ mode }: { mode: "success" | "fail" }) {
  const sp = useSearchParams();
  const [state, setState] = useState<"working" | "ok" | "error">(mode === "success" ? "working" : "error");
  const [text, setText] = useState(mode === "fail" ? sp.get("message") || "결제가 취소되었거나 실패했어요." : "");
  const started = useRef(false);

  useEffect(() => {
    if (mode !== "success" || started.current) return;
    started.current = true;
    const paymentKey = sp.get("paymentKey");
    const orderId = sp.get("orderId");
    const amount = Number(sp.get("amount"));
    if (!paymentKey || !orderId || !amount) {
      setState("error");
      setText("결제 정보가 없어요.");
      return;
    }
    fetch("/api/pay/toss/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentKey, orderId, amount }) })
      .then(async (res) => {
        const j = (await res.json().catch(() => ({}))) as { coins?: number; balance?: number; error?: string; message?: string };
        if (res.ok) {
          setState("ok");
          setText(`조약돌 ${j.coins ?? ""}개가 들어왔어요. 지금 잔액은 ${j.balance ?? ""}개예요.`);
        } else {
          setState("error");
          setText(j.message || (res.status === 503 ? "결제는 승인됐을 수 있어요. 이 화면을 새로고침하면 다시 확인해요." : "결제를 확인하지 못했어요."));
        }
      })
      .catch(() => {
        setState("error");
        setText("네트워크 오류예요. 이 화면을 새로고침하면 다시 확인해요.");
      });
  }, [mode, sp]);

  return (
    <div className="space-y-4">
      <p role="status" className={`font-bold ${state === "error" ? "text-hanok-err" : "text-hanok-text"}`}>{state === "working" ? "결제를 확인하고 있어요…" : text}</p>
      <div className="flex flex-wrap gap-2">
        {state !== "working" && (
          <a href={readReturnPath()} data-testid="pay-return" className="inline-block rounded-full bg-hanok-brown px-5 py-2.5 text-sm font-bold text-white">
            {state === "ok" ? "이어서 도유사주 보기" : "도유사주로 돌아가기"}
          </a>
        )}
        <Link href="/wallet" className="inline-block rounded-full border border-hanok-brown px-5 py-2.5 text-sm font-bold text-hanok-brown">내 지갑 보기</Link>
      </div>
    </div>
  );
}
