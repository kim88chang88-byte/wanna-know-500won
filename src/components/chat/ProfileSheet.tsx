"use client";
import { useState } from "react";
import AddPersonForm from "@/components/landing/AddPersonForm";
import { tasteBirthDate } from "@/lib/chatTaste";
import { getBrowserStorage } from "@/lib/drawCounter";

/** 저장된 내 정보가 없는 회원이 상담실에서 처음 물어볼 때: 생일을 받아 저장한 뒤 그 질문을 이어서 보내요. */
export default function ProfileSheet({ onSaved, onClose }: { onSaved: () => void; onClose: () => void }) {
  // 맛보기에서 적은 생일이 있으면 미리 채워 둬요
  const [birthDate] = useState(() => tasteBirthDate(getBrowserStorage()));
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/45" onClick={onClose}>
      <div data-testid="profile-sheet" role="dialog" aria-modal="true" aria-label="내 생일 알려 주기" onClick={(e) => e.stopPropagation()} className="max-h-[86vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-hanok-cream px-4 pb-[max(20px,env(safe-area-inset-bottom))] pt-5">
        <b className="text-[17px] text-hanok-ink">내 생일을 알려 주면 바로 답해 줄게</b>
        <p className="mt-1 text-xs leading-relaxed text-hanok-text">내 사주로 답하려면 생일이 필요해. 한 번만 저장해 두면 다음부터는 바로 답할 수 있어.</p>
        <AddPersonForm defaultDate={birthDate} edit={{ id: "me", label: "", birth: null }} onAdded={onSaved} onCancel={onClose} />
      </div>
    </div>
  );
}
