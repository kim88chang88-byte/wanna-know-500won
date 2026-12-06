"use client";

import DoriIcon from "./DoriIcon";
import { ConfirmChoice } from "@/components/ConfirmChoice";
import { useEffect, useState } from "react";
import { dayKey, getBrowserStorage } from "@/lib/drawCounter";
import { followupPrompt, markAnswered, pickVaultFollowup, readAnswered, readTodayChoice, saveChoice, type FollowupPick } from "@/lib/vaultFollowup";

const CLOSED_KEY = "wanna500:vault-followup:closed:v1";

function closedToday(): boolean {
  try {
    return getBrowserStorage()?.getItem(CLOSED_KEY) === dayKey(new Date());
  } catch {
    return false;
  }
}
function rememberClosed() {
  try {
    getBrowserStorage()?.setItem(CLOSED_KEY, dayKey(new Date()));
  } catch {
    /* 저장이 안 돼도 이번 방문에서만 닫혀요 */
  }
}

/**
 * 보관함에 있는 지난 풀이를 현실과 견줘 보게 묻는 안부 말풍선이에요. 헤더의 닉네임 버튼 아래에 펼쳐진 채 나타나고,
 * ✕로 닫으면 그냥 사라져요(오늘은 다시 튀어나오지 않아요). 어느 쪽을 골라도 응원으로 마무리해요.
 * 로그인한 회원에게만 보여요. variant: header = 헤더가 감싸 주는 relative 상자 안에서 absolute(예전 자리),
 * inline = 보관함 맨 위의 카드, chat = 도유 상담실 첫 화면에서 도리가 먼저 말을 거는 모양.
 */
export function VaultFollowupBubble({ onShow, variant = "header" }: { onShow?: (shown: boolean) => void; variant?: "header" | "inline" | "chat" }) {
  const [pick, setPick] = useState<FollowupPick | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  /** 상담실에서는 처음엔 한 줄로만 보여 주고, 답하기를 누르면 펼쳐요 */
  const [expanded, setExpanded] = useState(false);
  const [asking, setAsking] = useState<number | null>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    let alive = true;
    fetch("/api/vault", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { items?: Array<{ id: string; topic: string; premium?: boolean; created_at: string }> } | null) => {
        if (!alive || !data?.items) return;
        const now = new Date();
        const store = getBrowserStorage();
        const wasClosed = closedToday();
        // 오늘 이미 고른 답이 있으면 그 말풍선을 같은 답으로 다시 보여 줘요. (풀이를 보러 갔다 오거나 새로고침해도 그대로)
        const today = readTodayChoice(store, now);
        const kept = today ? pickVaultFollowup(data.items.filter((r) => r.id === today.id), now, []) : null;
        if (kept && today && today.index < followupPrompt(kept).check.options.length) {
          setPick(kept);
          setChosen(today.index);
          setOpen(!wasClosed);
          onShow?.(true);
          return;
        }
        const next = pickVaultFollowup(data.items, now, readAnswered(store));
        setPick(next);
        setOpen(!wasClosed);
        onShow?.(Boolean(next)); // 안부는 한 번에 하나만 보여 주려고, 위쪽에 알려요
      })
      .catch(() => {
        /* 못 불러와도 조용히 넘어가요 */
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!pick || !open) return null;
  const { title, check } = followupPrompt(pick);
  const close = () => {
    rememberClosed();
    setOpen(false);
    setAsking(null);
  };
  const choose = (i: number) => {
    setChosen(i);
    markAnswered(getBrowserStorage(), pick.id);
    saveChoice(getBrowserStorage(), pick.id, i, new Date());
  };

  const isChat = variant === "chat";
  const wrap =
    variant === "header"
      ? "vf-bubble absolute right-0 top-full z-50 mt-3 w-[min(19.5rem,calc(100vw-1.5rem))]"
      : isChat
        ? "vf-bubble mx-4 mt-3"
        : "vf-bubble mb-3";
  const box = `relative rounded-2xl border border-amber-300 bg-hanok-sand px-3.5 py-3 ${variant === "header" ? "shadow-[0_8px_22px_rgba(124,90,10,0.18)]" : "shadow-sm"}`;

  if (isChat && !expanded && chosen === null) {
    return (
      <div className={wrap} data-testid="vault-followup" data-variant={variant} role="region" aria-label="지난 풀이 안부">
        <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-hanok-sand px-3 py-2 shadow-sm">
          <DoriIcon className="!h-6 !w-6" />
          <p className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-hanok-ink">{title}</p>
          <button type="button" data-testid="vault-followup-expand" onClick={() => setExpanded(true)} className="shrink-0 rounded-full border border-amber-300 bg-hanok-cream px-2.5 py-1 text-[11.5px] font-bold text-hanok-brown active:scale-95">
            답하기
          </button>
          <button type="button" onClick={close} aria-label="안부 말풍선 닫기" data-testid="vault-followup-close" className="shrink-0 px-1 text-base leading-none text-hanok-muted">
            ✕
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={wrap} data-testid="vault-followup" data-variant={variant} role="region" aria-label="지난 풀이 안부">
      {variant === "header" && (
        <span aria-hidden="true" className="absolute -top-[7px] right-[5.4rem] h-3.5 w-3.5 rotate-45 border-l border-t border-amber-300 bg-hanok-sand sm:right-[6.4rem]" />
      )}
      <div className={box}>
        <div className="flex items-start gap-1">
          <p className="min-w-0 flex-1 text-[13px] font-bold leading-snug text-hanok-ink"><DoriIcon className="!h-6 !w-6" />{isChat ? `안녕! ${title}` : title}</p>
          <button type="button" onClick={close} aria-label="안부 말풍선 닫기" data-testid="vault-followup-close" className="-mr-1 -mt-0.5 shrink-0 px-1.5 text-base leading-none text-hanok-muted hover:text-hanok-text">
            ✕
          </button>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-slate-700">{check.question}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-x-[3px] gap-y-1.5">
          {check.options.map((o, i) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={chosen === i}
              disabled={chosen !== null}
              onClick={() => setAsking(i)}
              className={`whitespace-nowrap rounded-full border px-2 py-1.5 text-[11.5px] font-bold transition-colors ${chosen === i ? "border-amber-500 bg-hanok-sand0 text-white" : "border-amber-300 bg-hanok-cream text-hanok-brown hover:border-amber-500 disabled:opacity-60"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        {asking !== null && chosen === null && (
          <ConfirmChoice
            label={check.options[asking].label}
            onNo={() => setAsking(null)}
            onYes={() => {
              choose(asking);
              setAsking(null);
            }}
          />
        )}
        {chosen !== null && (
          <div role="status" className="mt-2.5">
            <p data-testid="vault-followup-reply" className="flow-root text-[13px] leading-relaxed text-hanok-ink">
              {check.options[chosen].message}{" "}
              <a href="/vault" className="float-right ml-1.5 inline-block whitespace-nowrap rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-3.5 py-1.5 text-xs font-bold text-hanok-ink">그때 풀이 다시 보기</a>
            </p>
            <div className="mt-2 text-right text-xs">
              <button type="button" onClick={close} className="text-hanok-muted underline">닫기</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
