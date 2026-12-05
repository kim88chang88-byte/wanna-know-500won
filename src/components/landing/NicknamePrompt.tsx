"use client";

import { useEffect, useState } from "react";
import { checkNickname, NICK_MAX } from "@/lib/auth/nickname";

const SNOOZE_KEY = "doyu-nick-snooze";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function snoozed(): boolean {
  try {
    const t = Number(window.localStorage.getItem(SNOOZE_KEY));
    return Number.isFinite(t) && t > Date.now();
  } catch {
    return false;
  }
}

/**
 * 닉네임이 비어 있는 로그인 사용자(예: 닉네임 동의를 안 한 카카오 회원)에게 이름을 한 번 물어요.
 * 방금 로그인했으면 바로, 이미 가입한 사람이면 "나중에"를 누른 지 7일이 지났을 때 다시 물어요.
 */
export default function NicknamePrompt({ loggedIn, nickname, justLoggedIn }: { loggedIn: boolean; nickname: string | null; justLoggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loggedIn && !nickname && (justLoggedIn || !snoozed())) setOpen(true);
  }, [loggedIn, nickname, justLoggedIn]);

  if (!open) return null;
  const shown = nick.replace(/\s+/g, " ").trim();

  function later() {
    try {
      window.localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
    } catch {
      /* 저장을 못 해도 이번만 닫아요 */
    }
    setOpen(false);
  }

  async function save() {
    const c = checkNickname(nick);
    if (!c.ok) {
      setError(c.error);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/email/nickname", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nickname: c.nick }) });
      if (res.ok) {
        window.location.reload();
        return;
      }
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(d?.error ?? "저장하지 못했어. 잠시 뒤에 다시 시도해 줘.");
    } catch {
      setError("저장하지 못했어. 잠시 뒤에 다시 시도해 줘.");
    }
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal="true" aria-label="닉네임 정하기">
      <div data-testid="nickname-prompt" className="flex w-full max-w-[26rem] flex-col gap-2.5 rounded-t-3xl bg-hanok-cream px-5 pb-6 pt-5 sm:rounded-3xl">
        <p className="text-center text-sm font-extrabold text-hanok-ink">{justLoggedIn ? "도리가 뭐라고 불러줄까?" : "도리가 이름을 불러 주고 싶어"}</p>
        <p className="text-center text-[11px] leading-relaxed text-hanok-muted">
          {justLoggedIn ? (
            <>
              풀이 속에서 도리가 불러 줄 이름이야.
              <br />
              나중에 바꾸거나 건너뛸 수도 있어.
            </>
          ) : (
            "닉네임을 정하면 풀이와 상담에서 이름으로 불러 줘."
          )}
        </p>
        <label htmlFor="nick-prompt-input" className="text-xs font-bold text-hanok-text">
          닉네임
        </label>
        <input
          id="nick-prompt-input"
          type="text"
          autoFocus
          value={nick}
          maxLength={NICK_MAX}
          autoComplete="nickname"
          onChange={(e) => {
            setNick(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => e.key === "Enter" && !busy && void save()}
          placeholder="예: 서윤, 달토끼"
          className="w-full rounded-xl border-[1.5px] border-hanok-line px-3 py-2.5 text-sm"
        />
        <p className="-mt-1.5 text-right text-[10px] text-hanok-muted">
          {nick.length} / {NICK_MAX}
        </p>
        {shown.length >= 2 && !error && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-center text-[11px] font-bold text-emerald-700">“{shown}님, 안녕해!”라고 불러 줄게</p>}
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-center text-[11px] font-bold text-rose-700">
            {error}
          </p>
        )}
        <button type="button" onClick={() => void save()} disabled={busy || shown.length < 2} className="w-full rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-xs font-bold text-hanok-ink disabled:opacity-50">
          {busy ? "저장하는 중…" : "정했어"}
        </button>
        <button type="button" onClick={later} className="text-center text-[11px] text-hanok-muted underline underline-offset-2">
          {justLoggedIn ? "건너뛰기 (회원님으로 부를게)" : "나중에 할게 (7일 뒤에 다시 물어봐)"}
        </button>
        <p className="text-center text-[10px] leading-relaxed text-hanok-muted">한글·영문·숫자·공백만, 2~10자까지 쓸 수 있어. 다른 사람에게 공개되는 아이디가 아니야.</p>
      </div>
    </div>
  );
}
