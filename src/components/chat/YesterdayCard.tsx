"use client";

import type { ChatRoom } from "@/lib/chatRooms";
import DoriIcon from "@/components/landing/DoriIcon";

/** 도란톡 첫 화면: 어제 나눈 이야기를 이어 가는 카드. 지난 대화가 없으면 아예 안 보여요. */
export default function YesterdayCard({ room, onOpen, onHide }: { room: ChatRoom | null; onOpen: (r: ChatRoom) => void; onHide: (r: ChatRoom) => void }) {
  if (!room) return null;
  return (
    <section data-testid="yesterday-card" aria-label="어제 이야기 이어 가기" className="mx-4 mt-3 rounded-2xl border border-amber-300 bg-hanok-sand px-3.5 py-3 shadow-sm">
      <p className="text-[13.5px] font-bold text-hanok-ink"><DoriIcon className="!h-6 !w-6" />어제 그 얘기, 어떻게 됐어?</p>
      <p className="mt-0.5 text-[12px] text-hanok-muted">{room.chip} 이야기</p>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" data-testid="yesterday-open" onClick={() => onOpen(room)} className="min-h-[40px] rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-4 text-[13px] font-extrabold text-hanok-ink shadow-sm active:scale-95">
          이어서 얘기하기
        </button>
        <button type="button" data-testid="yesterday-hide" onClick={() => onHide(room)} className="text-[12px] font-bold text-hanok-muted underline">
          이번엔 숨길래
        </button>
      </div>
    </section>
  );
}
