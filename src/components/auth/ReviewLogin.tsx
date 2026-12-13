"use client";

import { useState } from "react";

/** 결제 심사 담당자용 로그인 화면. 로그인하면 결제 테스트 화면으로 보내 줘요. */
export default function ReviewLogin() {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/auth/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, password }) });
      if (res.ok) {
        location.href = "/pay/toss";
        return;
      }
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      setMsg(j?.error ?? "로그인하지 못했어요.");
    } catch {
      setMsg("네트워크 오류예요. 다시 시도해 주세요.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" placeholder="아이디" className="w-full rounded-xl border border-hanok-line bg-white px-3 py-2" />
      <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" placeholder="비밀번호" className="w-full rounded-xl border border-hanok-line bg-white px-3 py-2" />
      <button disabled={busy || !id || !password} className="w-full rounded-xl bg-hanok-brown px-3 py-2 font-bold text-white disabled:opacity-50">{busy ? "확인 중…" : "로그인"}</button>
      {msg && <p role="alert" className="text-sm font-bold text-hanok-err">{msg}</p>}
    </form>
  );
}
