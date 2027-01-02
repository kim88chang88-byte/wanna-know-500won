"use client";

import { useEffect, useRef, useState } from "react";
import { getBrowserStorage } from "@/lib/drawCounter";
import { track } from "@/lib/track";
import { markWelcomeHidden, markWelcomeShown, readWelcomeState, shouldShowWelcome, WELCOME_BODY, WELCOME_EVENTS, WELCOME_TITLE, welcomeBlocked } from "@/lib/welcomePopup";
import type { TrackEvent } from "@/lib/visitTrack";

const PHOTO_ALT = "한복을 입고 두 손을 모은 호야, 보름이, 도리, 룡이, 몽실이가 벚꽃과 등불 아래에서 새해 인사를 해";
const POLL_MS = 1500;
const MAX_TRIES = 10; // 다른 창이 안 닫히면 오늘은 조용히 넘어가요(기록하지 않아서 다음에 다시 기회가 있어요)

/**
 * 로그인한 사람이 홈에 들어오면 하루 한 번 뜨는 환영 팝업. 로그인 전에는 부르는 쪽에서 아예 렌더하지 않아요.
 * modalOpen: 홈의 다른 모달(풀이 입력·로그인·결제 등)이 떠 있으면 true. 그동안은 기다려요.
 * 다른 팝업(정식 오픈 안내 등 role="dialog")이 떠 있어도 기다렸다가 닫히면 띄워요. 같은 화면에 두 팝업이 겹치지 않아요.
 */
export default function WelcomePopup({ onGoToday, modalOpen = false }: { onGoToday: () => void; modalOpen?: boolean }) {
  const [open, setOpen] = useState(false);
  const [skipToday, setSkipToday] = useState(false);
  const shown = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const modalRef = useRef(modalOpen);
  modalRef.current = modalOpen;

  // 띄울지 정하기: 조건이 되면 한 번만 띄우고 그날을 기록해요
  useEffect(() => {
    if (shown.current) return;
    const st = getBrowserStorage();
    if (!shouldShowWelcome(readWelcomeState(st, true))) return;
    let tries = 0;
    let timer: number | undefined;
    const attempt = () => {
      if (shown.current) return;
      const dialogUp = Boolean(document.querySelector('[role="dialog"]'));
      if (welcomeBlocked(modalRef.current, dialogUp)) {
        if (++tries < MAX_TRIES) timer = window.setTimeout(attempt, POLL_MS);
        return;
      }
      shown.current = true;
      markWelcomeShown(st);
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
      track(WELCOME_EVENTS.view as TrackEvent);
    };
    timer = window.setTimeout(attempt, 900);
    return () => window.clearTimeout(timer);
  }, []);

  // 열려 있는 동안: 뒤 화면 스크롤 잠금, 처음 버튼에 초점, Esc 로 닫기, Tab 이 팝업 밖으로 나가지 않게
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    card.current?.querySelector<HTMLElement>("[data-welcome-first]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(card.current?.querySelectorAll<HTMLElement>("button, input, a[href]") ?? []).filter((el) => !el.hasAttribute("disabled"));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, skipToday]);

  if (!open) return null;

  function close(goToday = false) {
    if (skipToday) markWelcomeHidden(getBrowserStorage());
    setOpen(false);
    if (goToday) {
      track(WELCOME_EVENTS.go as TrackEvent);
      onGoToday();
    } else {
      track(WELCOME_EVENTS.close as TrackEvent);
    }
    window.setTimeout(() => opener.current?.focus?.(), 0);
  }

  return (
    <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/55 px-4 py-4" data-testid="welcome-backdrop" onClick={() => close()}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        aria-describedby="welcome-body"
        data-testid="welcome-popup"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[380px] animate-[betaPop_.4s_cubic-bezier(.2,1.3,.4,1)] overflow-y-auto overflow-x-hidden rounded-[26px] border border-hanok-amber/60 bg-hanok-cream font-cute shadow-2xl"
      >
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/welcome-popup.webp" alt={PHOTO_ALT} width={960} height={431} loading="eager" decoding="async" draggable={false} className="block h-auto w-full" data-testid="welcome-photo" />
          <button
            type="button"
            aria-label="환영 팝업 닫기"
            data-testid="welcome-x"
            onClick={() => close()}
            className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-black/45 text-white active:scale-95"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <div className="px-5 pb-4 pt-4 text-center">
          <h2 id="welcome-title" className="text-[23px] leading-tight text-hanok-ink [word-break:keep-all]">
            {WELCOME_TITLE}
          </h2>
          <p id="welcome-body" className="mt-2 text-[15px] leading-relaxed text-hanok-text [word-break:keep-all]">
            {WELCOME_BODY}
          </p>
          <button
            type="button"
            data-welcome-first
            data-testid="welcome-go"
            onClick={() => close(true)}
            className="mt-4 flex min-h-[54px] w-full items-center justify-center rounded-full bg-hanok-brown px-4 text-[18px] text-white shadow-[0_3px_0_rgba(58,36,18,0.35)] active:scale-[0.98]"
          >
            오늘 운세 보러 가기
          </button>
          <div className="mt-2 flex items-center justify-between gap-2">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-left text-[14px] text-hanok-text">
              <input type="checkbox" data-testid="welcome-skip" checked={skipToday} onChange={(e) => setSkipToday(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#6b4423]" />
              오늘 하루 보지 않기
            </label>
            <button type="button" data-testid="welcome-close" onClick={() => close()} className="min-h-[44px] min-w-[64px] px-3 text-[16px] text-hanok-ink active:scale-95">
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
