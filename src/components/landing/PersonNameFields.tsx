"use client";

import { MAX_NICKNAME, MAX_RELATION } from "@/lib/personName";

const INPUT = "w-full rounded-xl border border-hanok-line bg-hanok-cream px-3 py-2 text-xs text-hanok-ink focus:outline-none focus:ring-2 focus:ring-hanok-amber";

/**
 * 다른 사람의 "관계"와 "이름·별명"을 두 칸으로 받아요. 둘 다 선택이에요.
 * 관계(엄마·친구)는 "엄마는"처럼 말할 때만 쓰고, 이름·별명은 부를 때 써요.
 */
export default function PersonNameFields({
  relation,
  nickname,
  onRelation,
  onNickname,
  quick,
  className = "",
}: {
  relation: string;
  nickname: string;
  onRelation: (v: string) => void;
  onNickname: (v: string) => void;
  /** 관계 빠른 선택 */
  quick?: string[];
  className?: string;
}) {
  return (
    <div data-testid="person-name-fields" className={`space-y-2 ${className}`}>
      <div>
        <label htmlFor="person-relation" className="mb-1 block text-[11px] font-bold text-hanok-text">관계 <span className="font-normal text-hanok-muted">(선택)</span></label>
        {quick && quick.length > 0 && (
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            {quick.map((w) => (
              <button
                key={w}
                type="button"
                data-testid="person-relation-quick"
                aria-pressed={relation === w}
                onClick={() => onRelation(relation === w ? "" : w)}
                className={`rounded-full border px-3 py-1.5 text-xs font-bold ${relation === w ? "border-hanok-amber bg-hanok-sand0 text-white" : "border-hanok-line bg-hanok-cream text-hanok-brown hover:bg-hanok-sand"}`}
              >
                {w}
              </button>
            ))}
          </div>
        )}
        <input
          id="person-relation"
          type="text"
          name="personRelation"
          data-testid="person-relation"
          autoComplete="off"
          value={relation}
          maxLength={MAX_RELATION}
          onChange={(e) => onRelation(e.target.value)}
          placeholder="예) 엄마, 친구, 연인"
          className={INPUT}
        />
      </div>
      <div>
        <label htmlFor="person-nickname" className="mb-1 block text-[11px] font-bold text-hanok-text">이름·별명 <span className="font-normal text-hanok-muted">(선택)</span></label>
        <input
          id="person-nickname"
          type="text"
          name="personNickname"
          data-testid="person-nickname"
          autoComplete="off"
          value={nickname}
          maxLength={MAX_NICKNAME}
          onChange={(e) => onNickname(e.target.value)}
          placeholder="예) 순자, 민수 (부를 때 쓸 이름)"
          className={INPUT}
        />
      </div>
      <p className="text-[11px] text-hanok-muted">관계는 "엄마는 …"처럼 말할 때, 이름·별명은 부를 때 써. 하나만 적어도 돼.</p>
    </div>
  );
}
