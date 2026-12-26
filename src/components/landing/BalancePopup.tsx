"use client";

import { useEffect, useRef, useState } from "react";
import { kstToday } from "@/lib/betaPopup";
import { activeSet, BALANCE_HIDE_KEY, BALANCE_SEEN_KEY, percentOf, popupDelayMs, resultFor, shouldShowBalance, type Counts, type Side } from "@/lib/balanceGame";
import { type ConcernRoomKey } from "@/lib/concernRooms";
import { loadRooms } from "@/lib/chatRooms";
import { getBrowserStorage, readCounts } from "@/lib/drawCounter";
import { OPEN_NOTICE_KEY, shouldShowOpenNotice } from "@/lib/openNotice";
import { ensureVid, track } from "@/lib/track";

/**
 * 첫 방문자에게 뜨는 밸런스게임 하단 시트. 게임과 결과까지는 로그인 없이 해 볼 수 있고,
 * 결과에서 "500원 뽑기"나 "도리에게 물어보기"를 누를 때만 기존 로그인 안내가 나와요.
 * 다른 팝업(오픈 안내)이 떠 있거나 입력 중이면 띄우지 않고, 한 번 보여 준 기기에는 다시 보여 주지 않아요.
 */
export default function BalancePopup({ onDraw, onChat }: { onDraw: (machineKey: string) => void; onChat: (key: ConcernRoomKey, question: string) => void }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0..2 = 질문, 3 = 결과
  const [picks, setPicks] = useState<Side[]>([]);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [voted, setVoted] = useState(false);
  const set = useRef(activeSet()).current;
  const started = useRef(false);

  // 띄울지 정하고, 조금 기다렸다가 띄워요
  useEffect(() => {
    const st = getBrowserStorage();
    let timer: number | undefined;
    const tryOpen = (retry: boolean) => {
      const seen = st?.getItem(BALANCE_SEEN_KEY) === "1";
      const hiddenDay = st?.getItem(BALANCE_HIDE_KEY) ?? null;
      const rooms = loadRooms(st);
      const used = (readCounts(st, new Date()).month ?? 0) > 0 || rooms.length > 0;
      let stored: string | null = null;
      try {
        stored = localStorage.getItem(OPEN_NOTICE_KEY);
      } catch {
        /* 못 읽으면 안내가 뜬 것으로 봐요 */
        stored = null;
      }
      const dialogUp = typeof document !== "undefined" && Boolean(document.querySelector('[role="dialog"]'));
      const typing = typeof document !== "undefined" && document.activeElement instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
      const ok = shouldShowBalance({ seen, hiddenDay, today: kstToday(), usedService: used, openNoticePending: shouldShowOpenNotice(stored, kstToday()) || dialogUp });
      if (!ok || typing) {
        // 다른 창이 막 닫히는 중일 수 있어 한 번만 더 봐요
        if (retry && !seen && !used) timer = window.setTimeout(() => tryOpen(false), 12000);
        return;
      }
      try {
        st?.setItem(BALANCE_SEEN_KEY, "1");
      } catch {
        /* 저장이 안 되면 이번 방문에만 보여요 */
      }
      track("balance_view");
      setOpen(true);
    };
    timer = window.setTimeout(() => tryOpen(true), popupDelayMs(window.location.search));
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) return null;

  // 닫을 때 바로 지우면 같은 탭에 반응하는 화면 효과(ClickBubbles)가 팝업이 사라진 뒤 눌린 곳을 보고 터져요. 한 박자 늦춰요.
  const hideSoon = () => {
    window.setTimeout(() => setOpen(false), 0);
  };

  const close = (forToday: boolean) => {
    if (forToday) {
      try {
        getBrowserStorage()?.setItem(BALANCE_HIDE_KEY, kstToday());
      } catch {
        /* 무시 */
      }
    }
    track("balance_close");
    hideSoon();
  };

  const q = set.questions[Math.min(step, 2)];
  const mine = picks[step];

  const pick = async (side: Side) => {
    if (mine) return;
    if (!started.current) {
      started.current = true;
      track("balance_start");
    }
    setPicks((p) => [...p.slice(0, step), side]);
    setCounts(null);
    setVoted(true);
    try {
      const res = await fetch("/api/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid: ensureVid(), set: set.id, q: step + 1, choice: side }) });
      const d = res.ok ? ((await res.json()) as { counts?: Counts | null }) : null;
      setCounts(d?.counts ?? null);
    } catch {
      setCounts(null);
    }
  };

  const next = () => {
    if (step === 2) track("balance_done");
    setStep(step + 1);
    setVoted(false);
    setCounts(null);
  };

  const btn = "min-h-[50px] w-full rounded-full text-[14.5px] font-bold active:scale-95";
  const result = step === 3 ? resultFor(set, picks) : null;

  return (
    <div data-no-click-fx="" className="fixed inset-0 z-[120] flex items-end bg-black/50" role="dialog" aria-modal="true" aria-label="밸런스게임" data-testid="balance-popup">
      <div className="mx-auto w-full max-w-[34rem] rounded-t-[26px] bg-hanok-cream px-[18px] pb-5 pt-3 shadow-[0_-8px_30px_rgba(0,0,0,0.25)]">
        <div aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#e6cf9c]" />
        <div className="flex items-center justify-between text-[12px] text-hanok-muted">
          <div className="flex gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <i key={i} className={`h-[5px] w-[22px] rounded-full ${i < Math.min(step + 1, 3) ? "bg-hanok-amber" : "bg-hanok-line"}`} />
            ))}
          </div>
          <span>{step < 3 ? `밸런스게임 ${step + 1}/3` : "결과"}</span>
          <button type="button" data-testid="balance-close" aria-label="닫기" onClick={() => close(false)} className="-mr-2 -mt-2 grid h-11 w-11 place-items-center rounded-full border border-hanok-line bg-hanok-sand text-[18px] text-hanok-text">
            ✕
          </button>
        </div>

        {result ? (
          <div data-testid="balance-result" className="mt-1">
            <div className="flex items-center gap-3 rounded-[20px] border border-[#f0cf85] bg-[#fffdf6] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={result.img} alt="" draggable={false} className="h-[74px] w-[74px] shrink-0 object-contain" />
              <div className="min-w-0">
                <p className="text-[12px] text-hanok-muted">나는 이런 타입</p>
                <p className="text-[17px] font-bold text-hanok-ink">{result.title}</p>
                <p className="text-[12px] text-hanok-muted">{result.line}</p>
              </div>
            </div>
            <p className="mt-2 text-center text-[11.5px] text-hanok-muted">재미로 만든 결과야. 진짜 내 사주랑 비교해 봐!</p>
            <button
              type="button"
              data-testid="balance-draw"
              onClick={() => {
                track("balance_draw");
                hideSoon();
                onDraw(result.machine);
              }}
              className={`${btn} chat-shine mt-2 bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm`}
            >
              🪙 500원으로 내 운 뽑기
            </button>
            <button
              type="button"
              data-testid="balance-chat"
              onClick={() => {
                track("balance_chat");
                hideSoon();
                onChat(result.concern, result.question);
              }}
              className={`${btn} mt-2 border border-[#f0cf85] bg-[#fffdf6] text-[#4a2a0c]`}
            >
              💬 도리에게 하루 3번 무료로 물어보기
            </button>
            <p className="mt-2 text-center text-[11px] text-hanok-muted">&ldquo;{result.question}&rdquo;를 미리 채워 둘게</p>
          </div>
        ) : (
          <div className="mt-1">
            <h2 className="mt-1 text-center font-cute text-[19px] leading-snug text-hanok-ink">{q.title}</h2>
            <p className="mb-3 mt-1 text-center text-[12px] text-hanok-muted">{q.hint}</p>
            {(["a", "b"] as const).map((side) => {
              const pct = voted && mine ? percentOf(counts, side) : null;
              const chosen = mine === side;
              return (
                <button
                  key={side}
                  type="button"
                  data-testid={`balance-${side}`}
                  disabled={Boolean(mine)}
                  onClick={() => void pick(side)}
                  className={`relative mb-2 block min-h-[66px] w-full overflow-hidden rounded-[20px] border-2 px-4 py-3 text-left text-[15px] font-bold leading-snug text-hanok-ink transition active:scale-[0.99] ${chosen ? "border-hanok-amber bg-hanok-sand" : "border-hanok-line bg-[#fffdf6]"}`}
                >
                  {pct !== null && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-hanok-amber/20" style={{ width: `${pct}%` }} />}
                  <span className="relative flex items-center gap-2 pr-12">
                    <b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hanok-sand text-[13px] text-hanok-brown">{side.toUpperCase()}</b>
                    <span>
                      {q[side].text}
                      {chosen && " ✔"}
                    </span>
                  </span>
                  {pct !== null && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[18px] text-hanok-brown">{pct}%</span>}
                </button>
              );
            })}
            {mine ? (
              <>
                <p data-testid="balance-stat" className="mb-2 text-center text-[11.5px] text-hanok-muted">
                  {percentOf(counts, mine) !== null && counts ? `같은 선택 ${percentOf(counts, mine)}% · 지금까지 ${counts.a + counts.b}명이 골랐어` : "아직 비율을 모으는 중이야. 투표가 쌓이면 보여 줄게"}
                </p>
                <button type="button" data-testid="balance-next" onClick={next} className={`${btn} bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm`}>
                  {step === 2 ? "결과 보기" : "다음 질문"}
                </button>
              </>
            ) : (
              <div className="flex items-center justify-between text-[12.5px] text-hanok-muted">
                <button type="button" data-testid="balance-hide-today" onClick={() => close(true)} className="min-h-[44px] px-1 underline underline-offset-4">
                  오늘은 그만 보기
                </button>
                <span>로그인 없이 바로 해볼 수 있어</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
