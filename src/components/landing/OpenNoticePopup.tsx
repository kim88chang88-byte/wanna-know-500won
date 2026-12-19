"use client";

import { useEffect, useState } from "react";
import { kstToday } from "@/lib/betaPopup";
import { OPEN_NOTICE_DATE_LABEL, OPEN_NOTICE_KEY, OPEN_NOTICE_VERSION, shouldShowOpenNotice } from "@/lib/openNotice";
import { TRIAL_NOTICE, TRIAL_PERIOD } from "@/lib/trialNotice";

/** 첫 화면 팝업: 체험 기간에는 새해 인사 + 오픈 예고, 정식 오픈 뒤에는 "정식 오픈" 안내(오픈 당일까지). 닫기만 눌러도 다시 뜨지 않아요. */
export default function OpenNoticePopup() {
  const [open, setOpen] = useState(false);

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
    try {
      localStorage.setItem(OPEN_NOTICE_KEY, OPEN_NOTICE_VERSION);
    } catch {
      /* 저장 실패는 무시 */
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
        {TRIAL_PERIOD ? (
          <>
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
              {TRIAL_NOTICE}
            </p>
          </>
        ) : (
          <>
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/open-grand.webp" alt="도리와 다섯 동물 친구들" width={1100} height={604} className="block h-auto w-full" draggable={false} />
              <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-hanok-cream to-transparent" />
            </div>
            <div className="px-4 pb-2.5 pt-0.5 text-center" data-testid="open-notice-grand">
              <span className="inline-block rounded-full bg-hanok-ink px-3 py-0.5 text-[12px] tracking-wide text-[#f6dfa8]">GRAND OPEN</span>
              <p className="mt-1.5 text-[13px] text-hanok-muted">{OPEN_NOTICE_DATE_LABEL}</p>
              <p className="mt-0.5 text-[24px] leading-tight text-hanok-ink">
                도유사주가
                <span className="block">정식 오픈했어요!</span>
              </p>
              <p className="mt-1.5 text-[14.5px] leading-normal text-hanok-text">
                도리와 친구들이 정식으로 찾아왔어요.
                <br />
                많은 사랑 부탁드려요 💛
              </p>
              <ul className="mt-2.5 space-y-1 rounded-xl bg-hanok-sand px-3 py-2 text-left text-[12.5px] leading-snug text-hanok-text">
                <li>
                  <b className="font-normal text-hanok-ink">매일 첫 1회 무료</b> · 로그인하면 도리가 공짜로 풀어줘요
                </li>
                <li>
                  <b className="font-normal text-hanok-ink">500원부터</b> · 조약돌 1개로 풀이 한 번
                </li>
                <li>
                  <b className="font-normal text-hanok-ink">프리미엄 종합 사주</b> · 20챕터, 약 100쪽 분량의 책으로 열어 봐요
                </li>
              </ul>
            </div>
          </>
        )}
        <div className="flex items-stretch border-t border-hanok-line">
          <button type="button" onClick={close} data-testid="open-notice-close" className="flex-1 py-3 text-[14px] text-hanok-brown active:scale-95">
            닫기
          </button>
          {!TRIAL_PERIOD && (
            <button type="button" onClick={close} data-testid="open-notice-go" className="flex-1 bg-hanok-ink py-3 text-[14px] text-[#f6dfa8] active:scale-95">
              오늘 운 보러 가기
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
