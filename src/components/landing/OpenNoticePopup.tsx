"use client";

import { useEffect, useState } from "react";
import { kstToday } from "@/lib/betaPopup";
import { OPEN_NOTICE_KEY, shouldShowOpenNotice } from "@/lib/openNotice";

/** 첫 화면 팝업: 새해 인사 + 정식 오픈 예고 + 오픈 베타 재화 초기화 안내. "오늘 하루 보지 않기 | 닫기" 줄이 있어요. */
export default function OpenNoticePopup() {
  const [open, setOpen] = useState(false);
  const [hideToday, setHideToday] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(OPEN_NOTICE_KEY);
    } catch {
      /* 저장소를 못 읽으면 그냥 보여줘요 */
    }
    if (shouldShowOpenNotice(stored, kstToday())) setOpen(true);
  }, []);

  if (!open) return null;

  const close = () => {
    if (hideToday) {
      try {
        localStorage.setItem(OPEN_NOTICE_KEY, kstToday());
      } catch {
        /* 저장 실패는 무시 */
      }
    }
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 px-5" role="dialog" aria-modal="true" aria-label="도유사주 정식 오픈 안내" data-testid="open-notice-popup" onClick={close}>
      <div className="relative max-h-[92dvh] w-full max-w-[360px] animate-[betaPop_.4s_cubic-bezier(.2,1.3,.4,1)] overflow-y-auto overflow-x-hidden rounded-[22px] bg-hanok-cream font-cute shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end px-2.5 pb-1.5 pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo-popup.webp" alt="도유사주" width={34} height={34} className="h-[34px] w-[34px] rounded-[10px] shadow-[0_2px_6px_rgba(58,36,18,0.3)]" draggable={false} />
        </div>
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/open-popup.webp" alt="새해 인사를 하는 도리와 다섯 동물 친구들" width={1100} height={608} className="block h-auto w-full" draggable={false} />
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-hanok-cream to-transparent" />
        </div>
        <div className="px-4 pb-2.5 pt-0.5 text-center">
          <p className="text-[25px] leading-tight text-hanok-ink">
            🎍 새해 복 많이 받으세요!
            <span className="block text-hanok-brown">도유사주가 곧 정식 오픈해요</span>
          </p>
          <p className="mt-1.5 text-[15px] leading-normal text-hanok-text">
            도리와 친구들이 더 멋지게 찾아올게요.
            <br />
            많은 사랑 부탁드려요 💛
          </p>
        </div>
        <p data-testid="open-notice-warning" className="mx-3.5 mb-3 rounded-xl border border-dashed border-hanok-line bg-hanok-sand px-2.5 py-2 text-[12px] leading-normal text-hanok-muted">
          ※ 오픈 베타 기간 동안 보유하신 재화(진주, 조약돌)는 정식 오픈 시 모두 초기화됩니다.
        </p>
        <div className="flex items-stretch border-t border-hanok-line">
          <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 py-3 text-[14px] text-hanok-muted">
            <input type="checkbox" checked={hideToday} onChange={(e) => setHideToday(e.target.checked)} className="h-4 w-4 accent-[#f09a2b]" data-testid="open-notice-hide-today" />
            오늘 하루 보지 않기
          </label>
          <span className="my-2.5 w-px bg-hanok-line" aria-hidden="true" />
          <button type="button" onClick={close} data-testid="open-notice-close" className="flex-1 py-3 text-[14px] text-hanok-brown active:scale-95">
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
