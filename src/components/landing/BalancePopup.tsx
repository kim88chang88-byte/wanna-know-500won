"use client";

import { useEffect, useRef, useState } from "react";
import { kstToday } from "@/lib/betaPopup";
import { BALANCE_HIDE_KEY, BALANCE_SEEN_KEY, MIN_VOTES_TO_SHOW, percentOf, popupDelayMs, shouldShowBalance, type Counts, type Side } from "@/lib/balanceGame";
import { AB_GAMES, ALLOC_AMOUNTS, ALLOC_TOTAL, LUCKS, allocResult, gameForVisitor, isValidAlloc, type AllocAvg, type GameId, type GameResult } from "@/lib/balanceGames";
import { concernRoom, type ConcernRoomKey } from "@/lib/concernRooms";
import { loadRooms } from "@/lib/chatRooms";
import { getBrowserStorage, readCounts } from "@/lib/drawCounter";
import { OPEN_NOTICE_KEY, shouldShowOpenNotice } from "@/lib/openNotice";
import { ensureVid, track } from "@/lib/track";
import type { BalanceGameEvent, TrackEvent } from "@/lib/visitTrack";

type Step = "view" | "start" | "done" | "draw" | "chat" | "close";

/**
 * 첫 방문자에게 뜨는 밸런스게임 하단 시트(3종 중 방문자마다 1개). 게임과 결과까지는 로그인 없이 해 볼 수 있고,
 * 결과에서 "내 운 뽑기"나 "물어보기"를 누를 때만 기존 로그인 안내가 나와요.
 * 다른 팝업(오픈 안내)이 떠 있거나 입력 중이면 띄우지 않고, 한 번 보여 준 기기에는 다시 보여 주지 않아요.
 */
export default function BalancePopup({ onDraw, onChat }: { onDraw: (machineKey: string) => void; onChat: (key: ConcernRoomKey | null, question: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [game, setGame] = useState<GameId>("love");
  const [pick, setPick] = useState<Side | null>(null); // A/B 게임: 고른 쪽
  const [counts, setCounts] = useState<Counts | null>(null);
  const [amounts, setAmounts] = useState<Array<number | null>>(() => LUCKS.map(() => null)); // 설계표: [재물, 연애, 성공, 건강]
  const [avg, setAvg] = useState<AllocAvg | null>(null);
  const [result, setResult] = useState<GameResult | null>(null);
  const started = useRef(false);

  // 게임 전체 합계(balance_*)와 게임별(balance_love_* 등) 단계를 같이 기록해요
  const gameRef = useRef<GameId>("love");
  const mark = (step: Step) => {
    track(`balance_${step}` as TrackEvent);
    track(`balance_${gameRef.current}_${step}` as BalanceGameEvent);
  };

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
      const g = gameForVisitor(ensureVid());
      gameRef.current = g;
      setGame(g);
      mark("view");
      setOpen(true);
    };
    timer = window.setTimeout(() => tryOpen(true), popupDelayMs(window.location.search));
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    mark("close");
    hideSoon();
  };

  const firstTouch = () => {
    if (started.current) return;
    started.current = true;
    mark("start");
  };

  /* A/B 게임: 고르면 투표하고 같은 선택 비율을 보여 줘요 */
  const pickSide = async (side: Side) => {
    if (pick || game === "alloc") return;
    firstTouch();
    setPick(side);
    setCounts(null);
    try {
      const res = await fetch("/api/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid: ensureVid(), set: game, q: 1, choice: side }) });
      const d = res.ok ? ((await res.json()) as { counts?: Counts | null }) : null;
      setCounts(d?.counts ?? null);
    } catch {
      setCounts(null);
    }
  };

  /* 설계표: 운마다 1~4만원, 합계가 10만원이 되면 결과를 볼 수 있어요 */
  const setAmount = (i: number, n: number) => {
    firstTouch();
    setAmounts((a) => a.map((v, j) => (j === i ? n : v)));
  };
  const total = amounts.reduce<number>((s, v) => s + (v ?? 0), 0);
  const allocOk = isValidAlloc(amounts);

  const showResult = async () => {
    if (game === "alloc") {
      if (!isValidAlloc(amounts)) return;
      setResult(allocResult(amounts));
      mark("done");
      try {
        const res = await fetch("/api/balance/alloc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vid: ensureVid(), amounts }) });
        const d = res.ok ? ((await res.json()) as { data?: AllocAvg | null }) : null;
        setAvg(d?.data ?? null);
      } catch {
        setAvg(null);
      }
      return;
    }
    if (!pick) return;
    setResult(AB_GAMES[game].results[pick]);
    mark("done");
  };

  const btn = "min-h-[50px] w-full rounded-full py-1.5 text-[14.5px] font-bold leading-snug active:scale-95";
  const ab = game === "alloc" ? null : AB_GAMES[game];

  return (
    <div data-no-click-fx="" className="fixed inset-0 z-[120] flex items-end bg-black/50" role="dialog" aria-modal="true" aria-label="밸런스게임" data-testid="balance-popup" data-game={game}>
      <div className="mx-auto max-h-[94dvh] w-full max-w-[34rem] overflow-y-auto rounded-t-[26px] bg-hanok-cream px-[18px] pb-5 pt-3 shadow-[0_-8px_30px_rgba(0,0,0,0.25)]">
        <div aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#e6cf9c]" />
        <div className="flex items-center justify-between text-[12px] text-hanok-muted">
          <span>{result ? "결과" : "밸런스게임"}</span>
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
            {game === "alloc" && (
              <p data-testid="balance-avg" className="mt-2 text-center text-[11.5px] text-hanok-muted">
                {avg && avg.n >= MIN_VOTES_TO_SHOW
                  ? `다른 사람들 평균: ${LUCKS.map((l, i) => `${l.label} ${avg.avg[i].toFixed(1)}만원`).join(" · ")} (${avg.n}명)`
                  : "다른 사람들의 평균 배분은 모으는 중이야. 참여가 쌓이면 보여 줄게"}
              </p>
            )}
            <p className="mt-2 text-center text-[11.5px] text-hanok-muted">재미로 만든 결과야. 진짜 내 사주랑 비교해 봐!</p>
            <button
              type="button"
              data-testid="balance-draw"
              onClick={() => {
                mark("draw");
                hideSoon();
                onDraw(result.machine);
              }}
              className={`${btn} chat-shine mt-2 bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm`}
            >
              🪙 로그인하고 내 운 뽑기
              <span className="block text-[11.5px] font-semibold">첫 1회 무료</span>
            </button>
            <button
              type="button"
              data-testid="balance-chat"
              onClick={() => {
                mark("chat");
                hideSoon();
                onChat(result.concern, result.question);
              }}
              className={`${btn} mt-2 border border-[#f0cf85] bg-[#fffdf6] text-[#4a2a0c]`}
            >
              💬 로그인하고 {result.concern ? `${concernRoom(result.concern).who}에게` : "도란톡에서"} 물어보기
              <span className="block text-[11.5px] font-semibold">하루 3번 무료</span>
            </button>
            {result.question && <p className="mt-2 text-center text-[11px] text-hanok-muted [word-break:keep-all]">로그인하면 &ldquo;{result.question}&rdquo; 바로 물어봐 줄게</p>}
          </div>
        ) : game === "alloc" ? (
          <div className="mt-1">
            <h2 className="mt-1 text-center font-cute text-[19px] leading-snug text-hanok-ink">10만원으로 올해 운을 설계한다면?</h2>
            <p className="mb-2 mt-1 text-center text-[12px] text-hanok-muted">진짜 돈이 아니라 상상 속 10만원이야. 운마다 1~4만원, 합계가 딱 10만원이 되게 골라 봐.</p>
            {LUCKS.map((l, i) => (
              <div key={l.key} className="mb-1.5 flex items-center gap-2" data-testid={`balance-row-${l.key}`}>
                <span className="w-[68px] shrink-0 text-[13.5px] font-bold text-hanok-ink">
                  {l.emoji} {l.label}
                </span>
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {ALLOC_AMOUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      data-testid={`balance-${l.key}-${n}`}
                      aria-pressed={amounts[i] === n}
                      onClick={() => setAmount(i, n)}
                      className={`min-h-[44px] rounded-full border-2 text-[13.5px] font-bold active:scale-95 ${amounts[i] === n ? "border-hanok-amber bg-hanok-sand text-hanok-brown" : "border-hanok-line bg-[#fffdf6] text-hanok-ink"}`}
                    >
                      {n}만
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <p data-testid="balance-total" className={`my-2 text-center text-[12.5px] ${total === ALLOC_TOTAL ? "font-bold text-hanok-brown" : "text-hanok-muted"}`}>
              합계 {total} / {ALLOC_TOTAL}만원
              {total > ALLOC_TOTAL ? " · 조금 줄여 봐" : total < ALLOC_TOTAL && amounts.every((v) => v !== null) ? " · 조금 더 써 봐" : ""}
            </p>
            <button type="button" data-testid="balance-next" disabled={!allocOk} onClick={() => void showResult()} className={`${btn} bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm disabled:opacity-40`}>
              결과 보기
            </button>
            <div className="mt-1 flex items-center justify-between text-[12.5px] text-hanok-muted">
              <button type="button" data-testid="balance-hide-today" onClick={() => close(true)} className="min-h-[44px] px-1 underline underline-offset-4">
                오늘은 그만 보기
              </button>
              <span>로그인 없이 바로 해볼 수 있어</span>
            </div>
          </div>
        ) : (
          ab && (
            <div className="mt-1">
              <h2 className="mt-1 text-center font-cute text-[19px] leading-snug text-hanok-ink">{ab.title}</h2>
              <p className="mb-3 mt-1 text-center text-[12px] text-hanok-muted">{ab.hint}</p>
              {(["a", "b"] as const).map((side) => {
                const pct = pick ? percentOf(counts, side) : null;
                const chosen = pick === side;
                return (
                  <button
                    key={side}
                    type="button"
                    data-testid={`balance-${side}`}
                    disabled={Boolean(pick)}
                    onClick={() => void pickSide(side)}
                    className={`relative mb-2 block min-h-[66px] w-full overflow-hidden rounded-[20px] border-2 px-4 py-3 text-left text-[15px] font-bold leading-snug text-hanok-ink transition active:scale-[0.99] ${chosen ? "border-hanok-amber bg-hanok-sand" : "border-hanok-line bg-[#fffdf6]"}`}
                  >
                    {pct !== null && <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-hanok-amber/20" style={{ width: `${pct}%` }} />}
                    <span className="relative flex items-center gap-2 pr-12">
                      <b className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-hanok-sand text-[13px] text-hanok-brown">{side.toUpperCase()}</b>
                      <span>
                        {ab[side]}
                        {chosen && " ✔"}
                      </span>
                    </span>
                    {pct !== null && <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[18px] text-hanok-brown">{pct}%</span>}
                  </button>
                );
              })}
              {pick ? (
                <>
                  <p data-testid="balance-stat" className="mb-2 text-center text-[11.5px] text-hanok-muted">
                    {percentOf(counts, pick) !== null && counts ? `같은 선택 ${percentOf(counts, pick)}% · 지금까지 ${counts.a + counts.b}명이 골랐어` : "아직 비율을 모으는 중이야. 투표가 쌓이면 보여 줄게"}
                  </p>
                  <button type="button" data-testid="balance-next" onClick={() => void showResult()} className={`${btn} bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[#4a2a0c] shadow-sm`}>
                    결과 보기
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
          )
        )}
      </div>
    </div>
  );
}
