"use client";

import { useImpression } from "@/lib/useImpression";
import { track } from "@/lib/track";

export const KAKAO_CHANNEL_URL = "https://pf.kakao.com/_RCrDX";

export type KakaoPlace = "result" | "chat" | "vault";

const COPY: Record<KakaoPlace, { text: string; button: string }> = {
  result: { text: "카카오톡에 도유사주 채널을 추가해 두면, 다음에 카톡에서 바로 열 수 있어.", button: "카카오톡 채널 추가하기" },
  chat: { text: "도란톡을 자주 쓴다면 카톡에 채널을 추가해 둬. 카톡에서 바로 찾아올 수 있어.", button: "카카오톡 채널 추가하기" },
  vault: { text: "보관해 둔 풀이를 다시 보러 오기 쉽게, 카톡에 채널을 추가해 둬.", button: "카카오톡 채널 추가하기" },
};

const VIEW_EVENT = { result: "kakao_view_result", chat: "kakao_view_chat", vault: "kakao_view_vault" } as const;
const ADD_EVENT = { result: "kakao_add_result", chat: "kakao_add_chat", vault: "kakao_add_vault" } as const;

/**
 * 카카오톡 채널 안내 카드. 다시 찾아올 길 하나만 가볍게 권해요.
 * 측정: 카드가 보인 사람(kakao_view·자리별)과 버튼을 누른 사람(kakao_add·자리별). 누른 것이지 실제로 친구가 된 건 아니에요.
 * 실제 친구 수는 카카오 채널 관리자센터의 친구 수 추이와 나란히 봐야 해요. 이 카드는 발송과 관계없이 링크만 열어요.
 */
export default function KakaoChannelCard({ place = "result" }: { place?: KakaoPlace }) {
  const viewAll = useImpression<HTMLDivElement>("kakao_view");
  const viewHere = useImpression<HTMLDivElement>(VIEW_EVENT[place]);
  const c = COPY[place];
  return (
    <div
      data-testid={`${place}-kakao`}
      ref={(el) => {
        viewAll.current = el;
        viewHere.current = el;
      }}
      className="mt-4 text-center"
    >
      <p className="text-[12.5px] text-hanok-muted [word-break:keep-all]">{c.text}</p>
      <a
        href={KAKAO_CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="kakao-add"
        onClick={() => {
          track("kakao_add");
          track(ADD_EVENT[place]);
        }}
        className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#fee500] px-5 text-[13px] font-bold text-[#3c1e1e] active:scale-[0.98]"
      >
        {c.button}
      </a>
    </div>
  );
}
