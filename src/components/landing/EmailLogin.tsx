"use client";

import { useEffect, useState } from "react";

/*
 * 이메일 인증번호 로그인 화면: 이메일 입력 → 6자리 번호 입력. 비밀번호는 없어요.
 * 로그인에 성공하면 소셜 로그인과 똑같이 "/?login=success" 로 돌아가 로그인 상태를 새로 읽어요.
 */

type Step = "email" | "code" | "nick" | "pw";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function EmailLogin({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [nick, setNick] = useState("");
  const [pw, setPw] = useState("");

  // 재전송 대기 시간(초)을 1초씩 줄여요.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function send() {
    const v = email.trim();
    if (!EMAIL_RE.test(v)) {
      setError("이메일 주소를 다시 확인해 줘.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/email/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: v }) });
      const data = (await res.json().catch(() => null)) as { error?: string; resendAfterSec?: number; retryAfterSec?: number } | null;
      if (res.ok) {
        setStep("code");
        setCode("");
        setCooldown(data?.resendAfterSec ?? 60);
      } else if (res.status === 503) {
        setError("이메일 로그인이 아직 열리지 않았어. 곧 열릴 예정이야 ❄️");
      } else {
        if (res.status === 429 && data?.retryAfterSec) setCooldown(Math.min(data.retryAfterSec, 3600));
        setError(data?.error ?? "인증번호를 보내지 못했어. 잠시 뒤에 다시 시도해 줘.");
      }
    } catch {
      setError("인증번호를 보내지 못했어. 잠시 뒤에 다시 시도해 줘.");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!/^\d{6}$/.test(code)) {
      setError("인증번호 6자리를 입력해 줘.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/email/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim(), code }) });
      const data = (await res.json().catch(() => null)) as { error?: string; needNickname?: boolean } | null;
      if (res.ok) {
        // 닉네임이 비어 있으면 한 번 물어요. (이미 있으면 바로 들어가요)
        if (data?.needNickname) {
          setStep("nick");
          setBusy(false);
          return;
        }
        window.location.href = "/?login=success";
        return;
      }
      setError(data?.error ?? "로그인에 실패했어. 잠시 뒤에 다시 시도해 줘.");
    } catch {
      setError("로그인에 실패했어. 잠시 뒤에 다시 시도해 줘.");
    }
    setBusy(false);
  }

  // 비밀번호로 로그인: 지금은 심사용으로 정해 둔 계정만 들어올 수 있어요. (서버가 한 계정만 허용)
  async function loginWithPassword() {
    const v = email.trim();
    if (v.length < 4 || pw.length < 1) {
      setError("이메일(아이디)과 비밀번호를 입력해 줘.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: v, password: pw }) });
      if (res.ok) {
        window.location.href = "/?login=success";
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.status === 404) setError("비밀번호 로그인은 아직 열리지 않았어. 인증번호로 로그인해 줘.");
      else setError(data?.error ?? "로그인에 실패했어. 잠시 뒤에 다시 시도해 줘.");
    } catch {
      setError("로그인에 실패했어. 잠시 뒤에 다시 시도해 줘.");
    }
    setBusy(false);
  }

  async function saveNick() {
    const v = nick.replace(/\s+/g, " ").trim();
    if (v.length < 2) {
      setError("닉네임은 2자 이상으로 써 줘.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/email/nickname", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nickname: v }) });
      if (res.ok) {
        window.location.href = "/?login=success";
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "저장하지 못했어. 잠시 뒤에 다시 시도해 줘.");
    } catch {
      setError("저장하지 못했어. 잠시 뒤에 다시 시도해 줘.");
    }
    setBusy(false);
  }

  if (step === "nick") {
    const shown = nick.replace(/\s+/g, " ").trim();
    return (
      <div data-testid="email-nick-form" className="flex flex-col gap-2.5">
        <p className="text-center text-sm font-extrabold text-hanok-ink">도리가 뭐라고 불러줄까?</p>
        <p className="text-center text-[11px] leading-relaxed text-hanok-muted">풀이 속에서 도리가 불러 줄 이름이야.<br />나중에 바꾸거나 건너뛸 수도 있어.</p>
        <label htmlFor="email-nick-input" className="text-xs font-bold text-hanok-text">
          닉네임
        </label>
        <input
          id="email-nick-input"
          type="text"
          autoFocus
          value={nick}
          maxLength={10}
          autoComplete="nickname"
          onChange={(e) => {
            setNick(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && !busy && saveNick()}
          placeholder="예: 서윤, 달토끼"
          className="w-full rounded-xl border-[1.5px] border-hanok-line px-3 py-2.5 text-sm"
        />
        <p className="-mt-1.5 text-right text-[10px] text-hanok-muted">{nick.length} / 10</p>
        {shown.length >= 2 && !error && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-[11px] font-bold text-emerald-700">“{shown}님, 안녕해!”라고 불러 줄게</p>}
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-center text-[11px] font-bold text-rose-700">
            {error}
          </p>
        )}
        <button type="button" onClick={saveNick} disabled={busy || shown.length < 2} className="w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
          {busy ? "저장하는 중…" : "정했어"}
        </button>
        <button type="button" onClick={() => (window.location.href = "/?login=success")} className="text-center text-[11px] text-hanok-muted underline underline-offset-2">
          건너뛰기 (회원님으로 부를게)
        </button>
        <p className="text-center text-[10px] leading-relaxed text-hanok-muted">한글·영문·숫자·공백만, 2~10자까지 쓸 수 있어. 다른 사람에게 공개되는 아이디가 아니야.</p>
      </div>
    );
  }

  return (
    <div data-testid="email-login-form" className="flex flex-col gap-2.5">
      {step === "pw" ? (
        <>
          <p className="text-center text-sm font-extrabold text-hanok-ink">비밀번호로 로그인</p>
          <label htmlFor="email-pw-id" className="text-xs font-bold text-hanok-text">
            이메일(아이디)
          </label>
          <input
            id="email-pw-id"
            type="text"
            autoComplete="username"
            autoFocus
            value={email}
            maxLength={254}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            className="w-full rounded-xl border-[1.5px] border-hanok-line px-3 py-2.5 text-sm"
          />
          <label htmlFor="email-pw-input" className="text-xs font-bold text-hanok-text">
            비밀번호
          </label>
          <input
            id="email-pw-input"
            type="password"
            autoComplete="current-password"
            value={pw}
            maxLength={200}
            onChange={(e) => {
              setPw(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && !busy && loginWithPassword()}
            className="w-full rounded-xl border-[1.5px] border-hanok-line px-3 py-2.5 text-sm"
          />
          <button type="button" onClick={loginWithPassword} disabled={busy} className="w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
            {busy ? "확인하는 중…" : "로그인하기"}
          </button>
        </>
      ) : step === "email" ? (
        <>
          <p className="text-center text-sm font-extrabold text-hanok-ink">이메일로 로그인</p>
          <p className="text-center text-[11px] text-hanok-muted">가입 여부와 상관없이 이 주소로 바로 시작해.</p>
          <label htmlFor="email-login-input" className="text-xs font-bold text-hanok-text">
            이메일 주소
          </label>
          <input
            id="email-login-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoFocus
            value={email}
            maxLength={254}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && !busy && send()}
            placeholder="me@example.com"
            className="w-full rounded-xl border-[1.5px] border-hanok-line px-3 py-2.5 text-sm"
          />
          <button type="button" onClick={send} disabled={busy || email.trim().length < 6} className="w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
            {busy ? "보내는 중…" : "인증번호 받기"}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-hanok-muted">입력한 주소로 6자리 인증번호를 보내. 메일이 안 보이면 스팸함도 확인해 줘.</p>
          <button
            type="button"
            data-testid="email-use-password"
            onClick={() => {
              setStep("pw");
              setError(null);
            }}
            className="text-center text-[11px] font-bold text-hanok-brown underline underline-offset-2"
          >
            비밀번호로 로그인
          </button>
        </>
      ) : (
        <>
          <p className="text-center text-sm font-extrabold text-hanok-ink">인증번호를 입력해 줘</p>
          <p className="text-center text-[11px] text-hanok-muted">{email.trim()} 으로 보냈어</p>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            maxLength={6}
            aria-label="인증번호 6자리"
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setError(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && !busy && verify()}
            placeholder="000000"
            className="w-full rounded-xl border-[1.5px] border-hanok-line bg-hanok-sand/40 px-3 py-3 text-center font-mono text-2xl font-extrabold tracking-[0.5em]"
          />
          <button type="button" onClick={verify} disabled={busy || code.length !== 6} className="w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
            {busy ? "확인하는 중…" : "로그인하기"}
          </button>
          <p className="text-center text-[11px] leading-relaxed text-hanok-muted">
            인증번호는 <b className="text-hanok-brown">10분</b> 동안만 쓸 수 있어.{" "}
            <button type="button" onClick={send} disabled={busy || cooldown > 0} className="font-bold text-hanok-brown underline underline-offset-2 disabled:text-hanok-muted disabled:no-underline">
              {cooldown > 0 ? `인증번호 다시 받기 (${cooldown}초)` : "인증번호 다시 받기"}
            </button>
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-center text-[11px] font-bold text-rose-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          if (step === "code" || step === "pw") {
            setStep("email");
            setError(null);
          } else {
            onBack();
          }
        }}
        className="text-center text-[11px] text-hanok-muted underline underline-offset-2"
      >
        {step === "code" ? "← 이메일 다시 입력" : step === "pw" ? "← 인증번호로 로그인" : "← 다른 방법으로 로그인"}
      </button>
      <p className="text-center text-[10px] leading-relaxed text-hanok-muted">이메일 주소는 인증번호를 보내는 데만 쓰고, 원문은 저장하지 않아.</p>
    </div>
  );
}
