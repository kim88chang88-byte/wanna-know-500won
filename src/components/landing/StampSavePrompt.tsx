"use client";

import { useEffect, useState } from "react";
import { dayKey, getBrowserStorage } from "@/lib/drawCounter";
import { shouldOfferStampSave, STAMP_PROMPT_KEY } from "@/lib/stampSync";
import type { StampView } from "./useStamps";

/**
 * 도장을 계정에 저장하자고 권하는 작은 카드. 로그인했고, 아직 저장을 켜지 않았고, 모아 둔 도장이 있을 때만 나와요.
 * 켜는 건 본인이 버튼을 눌렀을 때뿐이고, 저장하는 건 도장 받은 날짜뿐이에요. (생년월일·상담 내용은 저장하지 않아요.)
 */
export default function StampSavePrompt({ stamp }: { stamp: StampView | null }) {
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);
  const offer = Boolean(stamp?.onSave) && shouldOfferStampSave(stamp?.localCount ?? 0, null, dayKey(new Date()));

  useEffect(() => {
    if (!offer) return;
    let last: string | null = null;
    try {
      last = getBrowserStorage()?.getItem(STAMP_PROMPT_KEY) ?? null;
    } catch {
      /* 읽지 못하면 처음 보는 것으로 */
    }
    setHidden(!shouldOfferStampSave(stamp?.localCount ?? 0, last, dayKey(new Date())));
  }, [offer, stamp?.localCount]);

  if (!stamp?.onSave || hidden) return null;
  const later = () => {
    try {
      getBrowserStorage()?.setItem(STAMP_PROMPT_KEY, dayKey(new Date()));
    } catch {
      /* 저장 실패는 무시 */
    }
    setHidden(true);
  };
  return (
    <section data-testid="stamp-prompt" className="mt-3 rounded-[18px] border border-hanok-line bg-hanok-cream/80 px-4 py-3.5">
      <p className="text-[13.5px] font-bold text-hanok-ink">기기를 바꿔도 도장이 이어지게 할까?</p>
      <p className="mt-1 text-[12px] leading-relaxed text-hanok-muted [word-break:keep-all]">
        도장 받은 날짜만 내 계정에 저장해. 생년월일이나 상담 내용은 저장하지 않아. 언제든 지갑에서 끄고 지울 수 있어.
      </p>
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          data-testid="stamp-prompt-on"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            stamp.onSave?.();
          }}
          className="min-h-[44px] flex-1 rounded-full bg-hanok-sand px-4 text-[13px] font-bold text-hanok-brown active:scale-[0.98] disabled:opacity-60"
        >
          저장 켜기
        </button>
        <button type="button" data-testid="stamp-prompt-later" onClick={later} className="min-h-[44px] rounded-full px-4 text-[13px] font-bold text-hanok-muted">
          나중에
        </button>
      </div>
    </section>
  );
}
