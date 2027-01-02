"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { READ_FIRST_GO, READ_FIRST_STAY, READ_FIRST_TITLE, readFirstBody, type ReadFirstVault } from "@/lib/readFirst";

/**
 * 풀이를 읽는 중에 도란톡으로 넘어가기 전에 한 번 묻는 확인 창.
 * "풀이 계속 읽기"·오른쪽 위 X·바깥 영역·Esc 는 모두 창만 닫고(onStay) 읽던 자리를 그대로 둬요.
 * "도란톡으로 넘어가기"를 눌렀을 때만 onGo 로 원래의 이동을 해요.
 * 결과 화면의 등장 애니메이션 안에서는 fixed 가 화면이 아니라 긴 결과 영역에 붙어서, 창은 body 에 바로 띄워요.
 */
export default function ReadFirstConfirm({ vault, onStay, onGo, body, goLabel }: { vault: ReadFirstVault; onStay: () => void; onGo: () => void; /** 본문·이동 버튼 글을 바꿔 쓸 때(예: 보관함으로 이동) */ body?: string; goLabel?: string }) {
  const card = useRef<HTMLDivElement>(null);
  const stayRef = useRef(onStay);
  stayRef.current = onStay;

  // 열려 있는 동안: 뒤 화면 스크롤 잠금, 처음 버튼에 초점, Esc 로 닫기, Tab 이 창 밖으로 나가지 않게
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    card.current?.querySelector<HTMLElement>("[data-readfirst-first]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        stayRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(card.current?.querySelectorAll<HTMLElement>("button") ?? []).filter((el) => !el.hasAttribute("disabled"));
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
  }, []);

  return createPortal(
    <div data-no-click-fx="" data-testid="readfirst-backdrop" className="fixed inset-0 z-[145] flex items-center justify-center overscroll-contain bg-black/55 px-4 py-4" onClick={onStay}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="readfirst-title"
        aria-describedby="readfirst-body"
        data-testid="readfirst-dialog"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[360px] overflow-y-auto overscroll-contain rounded-[24px] border border-hanok-amber/60 bg-hanok-cream px-5 pb-5 pt-6 text-center font-cute shadow-2xl"
      >
        <button type="button" aria-label="확인 창 닫고 풀이 계속 읽기" data-testid="readfirst-x" onClick={onStay} className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full text-hanok-ink active:scale-95">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <h2 id="readfirst-title" className="px-6 text-[21px] leading-tight text-hanok-ink [word-break:keep-all]">{READ_FIRST_TITLE}</h2>
        <p id="readfirst-body" data-testid="readfirst-body" className="mt-2.5 text-[15px] leading-relaxed text-hanok-text [word-break:keep-all]">{body ?? readFirstBody(vault)}</p>
        <button
          type="button"
          data-readfirst-first
          data-testid="readfirst-stay"
          onClick={onStay}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-full bg-hanok-brown px-4 text-[17px] text-white shadow-[0_3px_0_rgba(58,36,18,0.35)] active:scale-[0.98]"
        >
          {READ_FIRST_STAY}
        </button>
        <button
          type="button"
          data-testid="readfirst-go"
          onClick={onGo}
          className="mt-2.5 flex min-h-[48px] w-full items-center justify-center rounded-full border-[1.5px] border-hanok-amber bg-hanok-cream px-4 text-[16px] text-hanok-brown active:scale-[0.98]"
        >
          {goLabel ?? READ_FIRST_GO}
        </button>
      </div>
    </div>,
    document.body,
  );
}
