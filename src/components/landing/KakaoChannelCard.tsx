"use client";

import { track } from "@/lib/track";

export const KAKAO_CHANNEL_URL = "https://pf.kakao.com/_RCrDX";

/** 결과 끝의 카카오톡 채널 안내. 다시 찾아올 길 하나만 가볍게 권해요. */
export default function KakaoChannelCard() {
  return (
    <div data-testid="result-kakao" className="mt-4 text-center">
      <p className="text-[12.5px] text-hanok-muted [word-break:keep-all]">카카오톡에 도유사주 채널을 추가해 두면 다시 찾아오기 쉬워.</p>
      <a
        href={KAKAO_CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("kakao_add")}
        className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#fee500] px-5 text-[13px] font-bold text-[#3c1e1e] active:scale-[0.98]"
      >
        카카오톡 채널 추가하기
      </a>
    </div>
  );
}
