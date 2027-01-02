"use client";

import { useState } from "react";
import { CALL_NAME_MAX, checkCallName } from "@/lib/callNamePref";

/** 도리가 불러 줄 이름을 정하는 창. 처음 들어올 때 한 번, 그다음엔 언제든 바꿀 수 있어요. 무료 질문 횟수는 쓰지 않아요. */
export default function CallNameSheet({ current, onSave, onClose }: { current: string | null; onSave: (name: string | null) => void; onClose: () => void }) {
  const [value, setValue] = useState(current ?? "");
  const [error, setError] = useState<string | null>(null);

  function save() {
    if (!value.trim()) {
      onSave(null);
      return;
    }
    const c = checkCallName(value);
    if (!c.ok) {
      setError(c.error);
      return;
    }
    onSave(c.name);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45" onClick={onClose}>
      <div data-testid="call-name-sheet" role="dialog" aria-modal="true" aria-label="불러 줄 이름 정하기" onClick={(e) => e.stopPropagation()} className="w-full max-w-[480px] rounded-t-3xl bg-hanok-cream px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5">
        <b className="text-[17px] text-hanok-ink">도리가 뭐라고 불러줄까?</b>
        <p className="mt-1 text-xs leading-relaxed text-hanok-text">별명이든 이름이든 네가 듣고 싶은 대로 적어 줘. 안 적으면 이름 없이 편하게 말할게. 언제든 바꿀 수 있고, 무료 질문 횟수는 줄지 않아.</p>
        <input
          data-testid="call-name-input"
          value={value}
          maxLength={CALL_NAME_MAX}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) save();
          }}
          placeholder="예: 지수, 달님, 코코"
          aria-label="불러 줄 이름"
          className="mt-3 h-[46px] w-full rounded-2xl border-[1.5px] border-hanok-line bg-white px-4 text-[15px] outline-none focus:border-hanok-amber"
        />
        {error && <p className="mt-1 text-[12px] text-red-600">{error}</p>}
        <div className="mt-3 flex gap-2">
          <button type="button" data-testid="call-name-skip" onClick={() => onSave(null)} className="h-[46px] flex-1 rounded-2xl border border-hanok-line bg-white text-[14px] font-bold text-hanok-muted">
            {current ? "이름 없이 부르기" : "건너뛰기"}
          </button>
          <button type="button" data-testid="call-name-save" onClick={save} className="h-[46px] flex-[1.4] rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-[14px] font-extrabold text-hanok-ink">
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
