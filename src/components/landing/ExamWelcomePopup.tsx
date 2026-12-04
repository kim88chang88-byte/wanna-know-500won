"use client";

import { useEffect, useState } from "react";
import { kstToday } from "@/lib/betaPopup";
import { EXAM_WELCOME_KEY, shouldShowExamWelcome } from "@/lib/examWelcome";

/** 수능이 끝난 수험생을 반기는 첫 화면 팝업. 이미지 아래 "오늘 하루 보지 않기 | 닫기" 줄만 있어요. */
export default function ExamWelcomePopup() {
  const [open, setOpen] = useState(false);
  const [hideToday, setHideToday] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(EXAM_WELCOME_KEY);
    } catch {
      /* 저장소를 못 읽으면 그냥 보여줘요 */
    }
    if (shouldShowExamWelcome(stored, kstToday())) setOpen(true);
  }, []);

  if (!open) return null;

  const close = () => {
    if (hideToday) {
      try {
        localStorage.setItem(EXAM_WELCOME_KEY, kstToday());
      } catch {
        /* 저장 실패는 무시 */
      }
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 px-5" role="dialog" aria-modal="true" aria-label="2027 수험생 환영 안내" data-testid="exam-welcome-popup" onClick={close}>
      <div className="relative w-fit min-w-[260px] max-w-full animate-[betaPop_.4s_cubic-bezier(.2,1.3,.4,1)] overflow-hidden rounded-[22px] bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/exam-welcome.webp" alt="2026년도 고생 많았어! 2027년도 도리와 함께 힘내보자" width={992} height={1346} className="mx-auto block h-auto max-h-[62dvh] w-auto max-w-[min(360px,100%)]" draggable={false} />
        <div className="flex items-stretch border-t border-[#ece8f4]">
          <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3.5 text-[13px] font-bold text-[#7a7590]">
            <input type="checkbox" checked={hideToday} onChange={(e) => setHideToday(e.target.checked)} className="h-4 w-4 accent-[#5a3fd0]" data-testid="exam-hide-today" />
            오늘 하루 보지 않기
          </label>
          <span className="my-2.5 w-px bg-[#e3deee]" aria-hidden="true" />
          <button type="button" onClick={close} data-testid="exam-welcome-close" className="flex-1 py-3.5 text-[14px] font-extrabold text-[#5a3fd0] active:scale-95">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
