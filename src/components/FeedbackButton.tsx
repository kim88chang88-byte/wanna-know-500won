"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { FEEDBACK_CATEGORIES, MAX_FEEDBACK_CONTACT, MAX_FEEDBACK_TEXT, MIN_FEEDBACK_TEXT, feedbackEnabled, type FeedbackCategory } from "@/lib/feedback";

const HIDDEN_PREFIXES = ["/admin", "/pay", "/review-login"];

/** 화면 오른쪽 아래의 "도리에게 한마디" 버튼 + 바텀시트. NEXT_PUBLIC_FEEDBACK_ON=1 일 때만 보여요. */
export default function FeedbackButton() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [cat, setCat] = useState<FeedbackCategory | null>(null);
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!feedbackEnabled() || HIDDEN_PREFIXES.some((p) => path.startsWith(p))) return null;
  // 도란톡 화면은 아래쪽에 입력창이 있어서 버튼을 위쪽 오른쪽에 둬요.
  const onChat = path.startsWith("/chat");

  const close = () => {
    setOpen(false);
    if (done) {
      setDone(false);
      setCat(null);
      setText("");
      setContact("");
    }
    setErr("");
  };
  const canSend = cat !== null && text.trim().length >= MIN_FEEDBACK_TEXT && !busy;
  const send = async () => {
    if (!canSend || !cat) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: cat, text, contact, path }),
      });
      if (res.ok) setDone(true);
      else setErr(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "보내지 못했어. 잠시 뒤에 다시 해 줘.");
    } catch {
      setErr("연결이 불안정해. 잠시 뒤에 다시 해 줘.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="feedback-open"
        onClick={() => setOpen(true)}
        className={`fixed right-3 z-[60] rounded-full border border-hanok-line bg-white/95 px-3 py-1.5 text-[11.5px] font-bold text-hanok-brown shadow-md lg:bottom-5 ${onChat ? "top-[4.25rem]" : "bottom-[5.25rem]"}`}
      >
        도리에게 한마디
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[150] flex items-end justify-center bg-black/40" onClick={close}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="도리에게 한마디"
              data-testid="feedback-sheet"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92dvh] w-full max-w-[34rem] overflow-y-auto overscroll-contain rounded-t-3xl bg-hanok-cream px-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] pt-5"
            >
              {done ? (
                <div className="py-8 text-center" data-testid="feedback-done">
                  <p className="font-serifKr text-lg font-bold text-hanok-ink">잘 받았어, 고마워</p>
                  <p className="mt-2 text-[12.5px] text-hanok-muted">남겨 준 이야기는 서비스를 고치는 데 참고할게.</p>
                  <button type="button" onClick={close} className="mt-5 rounded-full bg-hanok-brown px-6 py-2.5 text-sm font-bold text-white">닫기</button>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serifKr text-lg font-bold text-hanok-ink">도리에게 한마디</h2>
                    <button type="button" aria-label="닫기" onClick={close} className="text-xl leading-none text-hanok-muted">×</button>
                  </div>
                  <div role="radiogroup" aria-label="종류" className="mt-3 grid grid-cols-2 gap-2">
                    {FEEDBACK_CATEGORIES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={cat === c.id}
                        data-testid={`feedback-cat-${c.id}`}
                        onClick={() => { setCat(c.id); area.current?.focus(); }}
                        className={`rounded-xl border px-3 py-2.5 text-sm font-bold ${cat === c.id ? "border-hanok-brown bg-hanok-brown text-white" : "border-hanok-line bg-white text-hanok-ink"}`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    ref={area}
                    data-testid="feedback-text"
                    value={text}
                    onChange={(e) => setText(e.target.value.slice(0, MAX_FEEDBACK_TEXT))}
                    rows={5}
                    placeholder="불편했던 점, 바라는 점을 편하게 적어 줘"
                    className="mt-3 w-full resize-none rounded-xl border border-hanok-line bg-white p-3 text-[15px] text-hanok-ink"
                  />
                  <div className="mt-0.5 text-right text-[10px] text-hanok-muted">{text.length}/{MAX_FEEDBACK_TEXT}</div>
                  <label className="mt-1 block text-[12px] font-bold text-hanok-ink">
                    연락처 <span className="font-normal text-hanok-muted">(선택 입력)</span>
                    <input
                      data-testid="feedback-contact"
                      value={contact}
                      onChange={(e) => setContact(e.target.value.slice(0, MAX_FEEDBACK_CONTACT))}
                      placeholder="이메일 등 — 안 적어도 돼"
                      className="mt-1 w-full rounded-xl border border-hanok-line bg-white p-2.5 text-[14px] font-normal"
                    />
                  </label>
                  <p className="mt-2 text-[11px] leading-relaxed text-hanok-muted">
                    남긴 글은 서비스 개선과 문의 확인에만 쓰고, 개별 답장은 드리지 못할 수 있어. 주민번호·카드번호 같은 민감한 정보는 적지 마.
                  </p>
                  {err && <p role="alert" className="mt-2 text-[12px] font-bold text-red-600">{err}</p>}
                  <button
                    type="button"
                    data-testid="feedback-send"
                    disabled={!canSend}
                    onClick={() => void send()}
                    className="mt-3 w-full rounded-full bg-hanok-brown py-3 text-sm font-bold text-white disabled:opacity-40"
                  >
                    {busy ? "보내는 중…" : "보내기"}
                  </button>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
