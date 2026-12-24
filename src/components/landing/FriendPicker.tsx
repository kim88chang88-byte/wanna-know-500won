"use client";

import Icon from "@/components/Icon";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { FREE_PRICE_LABEL, MACHINES, type MachineCard } from "./data";
import { IMAGES } from "./images";
import SafeImage from "./SafeImage";
import { beltCardStyle, beltCenterIndex, beltOffset, beltTargetPos } from "./beltMath";
import { TRIAL_NOTICE, TRIAL_PERIOD, TRIAL_PRICE_NOTE } from "@/lib/trialNotice";
import { playBeltChime, playBeltTick, unlockBeltSound } from "./beltSound";

/** 카드마다 그 운을 맡은 친구의 장면 그림이에요 */
const SCENE: Record<string, string> = {
  "machine-study": "/images/scene-dori.webp",
  "machine-success": "/images/scene-dragon.webp",
  "machine-compat": "/images/scene-pair.webp",
  "machine-money": "/images/scene-rabbit.webp",
  "machine-love": "/images/scene-panda.webp",
  "machine-health": "/images/scene-fox.webp",
};

/** 가운데 카드가 되면 정지 그림 위에 겹쳐 보이는 움직이는 그림 (가운데가 된 카드만 불러와요) */
const MOTION: Record<string, string> = {
  "machine-study": "/images/motion-dori.webp",
  "machine-success": "/images/motion-dragon.webp",
  "machine-compat": "/images/motion-pair.webp",
  "machine-money": "/images/motion-rabbit.webp",
  "machine-love": "/images/motion-panda.webp",
  "machine-health": "/images/motion-fox.webp",
};

export type SpinHandler = (key: string, fortune: string, price: string, premium?: boolean) => void;

/**
 * 운세 카드: 운마다 맡은 동물 친구가 있어요. 카드가 둥근 벨트처럼 돌아가고, 가운데 카드만 컬러로 반짝여요.
 * 좌우로 밀면 물방울 "퐁" 소리가 나요. 가운데 카드를 누르면 그 친구가 폴짝 뛰며 아래에서 말풍선 창이 올라오고,
 * "물어보기"를 누르면 지금까지와 같은 뽑기 흐름(조약돌 연출 → 입력 창)으로 이어져요.
 */
/** 로그인 여부와 오늘 남은 무료·뽑기권. 모달 버튼 문구를 이 값으로 정해요. (모르면 비로그인으로 봐요) */
export interface PickerAccess {
  loggedIn: boolean;
  freeLeft: number;
  tickets: number;
}

export default function FriendPicker({ onSpin, lastKey = null, access, startKey = null }: { onSpin: SpinHandler; lastKey?: string | null; access?: PickerAccess; /** 주제 페이지에서 넘어온 경우 가운데에 둘 카드 */ startKey?: string | null }) {
  const [picked, setPicked] = useState<MachineCard | null>(null);
  const [hop, setHop] = useState<{ key: string; n: number } | null>(null);
  const [pos, setPos] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [sound, setSound] = useState(true);
  const [seen, setSeen] = useState<string[]>([]);
  const [motionOk, setMotionOk] = useState(false);

  const drag = useRef<{ x: number; pos: number; lx: number; lt: number; v: number; id: number } | null>(null);
  const moved = useRef(false);
  const capturing = useRef(false);
  const changedInGesture = useRef(false);
  const chimeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevCenter = useRef(0);
  const soundRef = useRef(true);

  const n = MACHINES.length;
  const center = beltCenterIndex(pos, n);

  useEffect(() => {
    const i = MACHINES.findIndex((m) => m.key === startKey);
    if (i >= 0) setPos((p) => beltTargetPos(i, p, n));
  }, [startKey, n]);

  // 움직임 줄이기·데이터 절약 설정이면 움직이는 그림은 쓰지 않아요
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setMotionOk(!reduce && !saveData);
  }, []);

  // 가운데가 된 카드의 움직이는 그림만 불러와요
  useEffect(() => {
    if (!motionOk) return;
    const key = MACHINES[center].key;
    setSeen((a) => (a.includes(key) ? a : [...a, key]));
  }, [center, motionOk]);

  // 소리 켬/끔은 기억해 둬요
  useEffect(() => {
    try {
      if (localStorage.getItem("doyu-belt-sound") === "off") {
        setSound(false);
        soundRef.current = false;
      }
    } catch {
      /* 저장소를 못 써도 괜찮아요 */
    }
  }, []);

  // 가운데 카드가 바뀔 때마다 "띠링", 멈추면 차임
  useEffect(() => {
    if (prevCenter.current === center) return;
    prevCenter.current = center;
    changedInGesture.current = true;
    if (soundRef.current) playBeltTick(center);
    if (chimeTimer.current) clearTimeout(chimeTimer.current);
    chimeTimer.current = setTimeout(() => {
      if (!drag.current && soundRef.current) {
        playBeltChime();
        changedInGesture.current = false;
      }
    }, 320);
  }, [center]);

  useEffect(() => () => {
    if (chimeTimer.current) clearTimeout(chimeTimer.current);
  }, []);

  function step(by: number) {
    unlockBeltSound();
    setDragging(false);
    setPos((p) => Math.round(p) + by);
  }

  function goTo(i: number) {
    unlockBeltSound();
    setDragging(false);
    setPos((p) => beltTargetPos(i, p, n));
  }

  function toggleSound() {
    const next = !sound;
    setSound(next);
    soundRef.current = next;
    try {
      localStorage.setItem("doyu-belt-sound", next ? "on" : "off");
    } catch {
      /* 저장소를 못 써도 괜찮아요 */
    }
    if (next) {
      unlockBeltSound();
      playBeltTick(center);
    }
  }

  function pick(m: MachineCard) {
    setHop((h) => ({ key: m.key, n: (h?.n ?? 0) + 1 }));
    setPicked(m);
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    unlockBeltSound();
    drag.current = { x: e.clientX, pos, lx: e.clientX, lt: Date.now(), v: 0, id: e.pointerId };
    moved.current = false;
    capturing.current = false;
    changedInGesture.current = false;
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = drag.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (!moved.current && Math.abs(dx) > 6) {
      moved.current = true;
      setDragging(true);
      try {
        e.currentTarget.setPointerCapture(s.id);
        capturing.current = true;
      } catch {
        /* 못 잡아도 드래그는 돼요 */
      }
    }
    if (!moved.current) return;
    const now = Date.now();
    const dt = Math.max(1, now - s.lt);
    s.v = (e.clientX - s.lx) / dt;
    s.lx = e.clientX;
    s.lt = now;
    setPos(s.pos - dx / 135);
  }

  function onPointerUp() {
    const s = drag.current;
    drag.current = null;
    if (!s || !moved.current) return;
    setDragging(false);
    setPos((p) => Math.round(p - s.v * 1.3));
    if (chimeTimer.current) clearTimeout(chimeTimer.current);
    chimeTimer.current = setTimeout(() => {
      if (soundRef.current) playBeltChime();
    }, 340);
    // 드래그가 끝난 직후 생기는 클릭은 무시해요
    setTimeout(() => {
      moved.current = false;
    }, 80);
  }

  function onKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    }
  }

  return (
    <>
      <div
        data-testid="machine-grid"
        role="group"
        aria-roledescription="회전 카드"
        aria-label="운세 카드. 좌우 방향키로 돌릴 수 있어요"
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative rounded-3xl focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
      >
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? "효과음 끄기" : "효과음 켜기"}
          className="absolute right-1 top-1 z-[130] flex h-9 w-9 items-center justify-center rounded-full border border-hanok-line bg-hanok-cream text-[15px] font-bold text-hanok-brown shadow-sm active:scale-95"
        >
          <span aria-hidden="true">{sound ? "♪" : "–"}</span>
        </button>

        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClickCapture={(e) => {
            if (moved.current) {
              e.stopPropagation();
              e.preventDefault();
            }
          }}
          className="relative mx-auto h-[372px] w-full max-w-[480px] cursor-grab select-none overflow-hidden [perspective-origin:50%_45%] [perspective:900px] [touch-action:pan-y] active:cursor-grabbing"
        >
          <div className="absolute inset-0 [transform-style:preserve-3d]">
            {MACHINES.map((m, i) => {
              const d = beltOffset(i, pos, n);
              const st = beltCardStyle(d);
              const isCenter = i === center;
              return (
                <div
                  key={m.key}
                  className="absolute left-1/2 top-[40px] -ml-[94px] h-[262px] w-[188px]"
                  style={{
                    transform: st.transform,
                    filter: st.filter,
                    opacity: st.opacity,
                    zIndex: st.zIndex,
                    transition: dragging ? "none" : "transform .5s cubic-bezier(.22,.9,.3,1), filter .5s, opacity .5s",
                    pointerEvents: st.opacity < 0.05 ? "none" : "auto",
                  }}
                >
                  <span aria-hidden="true" className="belt-glow" style={{ opacity: st.focus }} />
                  <button
                    type="button"
                    id={m.key}
                    data-testid="machine-card"
                    aria-label={isCenter ? `${m.name}: ${m.friend}에게 물어보기` : `${m.name} 카드를 가운데로`}
                    aria-haspopup={isCenter ? "dialog" : undefined}
                    tabIndex={isCenter ? 0 : -1}
                    onClick={() => (isCenter ? pick(m) : goTo(i))}
                    className="relative flex h-full w-full flex-col items-center overflow-hidden rounded-[26px] border border-hanok-line/90 bg-hanok-cream p-2 text-center shadow-[0_10px_24px_rgba(58,36,18,0.28)] focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
                  >
                    <span key={hop?.key === m.key ? hop.n : 0} className={`relative block h-[172px] w-full shrink-0 overflow-hidden rounded-[18px] bg-hanok-sand ${hop?.key === m.key ? "friend-hop" : ""}`}>
                      <SafeImage src={SCENE[m.key] ?? IMAGES[m.image]} alt="" className="pointer-events-none h-full w-full object-cover" fallback={m.emoji} />
                      {motionOk && MOTION[m.key] && seen.includes(m.key) && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={MOTION[m.key]}
                          alt=""
                          draggable={false}
                          aria-hidden="true"
                          data-testid="card-motion"
                          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
                          style={{ opacity: isCenter ? 1 : 0 }}
                        />
                      )}
                      <span aria-hidden="true" className="belt-sheen" style={{ opacity: st.focus }} />
                    </span>
                    <span className="mt-2 px-1 font-cute text-[18px] leading-tight text-hanok-ink">{m.name}</span>
                    <span className="mt-0.5 px-1 text-[11.5px] leading-snug text-hanok-muted [word-break:keep-all]">{m.short}</span>
                    <span data-testid="card-price" aria-hidden={!isCenter} style={{ opacity: st.focus }} className="mt-2 whitespace-nowrap rounded-full bg-hanok-sand px-2.5 py-1 text-[11px] font-bold text-hanok-brown">
                      {m.premium ? "1,000원 (조약돌 2개)" : "500원 (조약돌 1개)"}
                    </span>
                    {TRIAL_PERIOD && (
                      <span aria-hidden={!isCenter} style={{ opacity: st.focus }} className="mt-1 whitespace-nowrap text-[10px] text-hanok-muted">
                        ({TRIAL_PRICE_NOTE})
                      </span>
                    )}
                  </button>
                  {m.sticker === "NEW" && (
                    <span data-testid="machine-sticker" className="pointer-events-none absolute -right-1 -top-2 z-10 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-2 py-0.5 text-[10.5px] font-black tracking-wide text-hanok-ink ring-2 ring-hanok-cream">
                      NEW
                    </span>
                  )}
                  {lastKey === m.key && (
                    <span data-testid="last-drawn" className="pointer-events-none absolute -top-2 left-2.5 z-10 rounded-full border border-hanok-line bg-hanok-cream px-2 py-0.5 text-[10px] font-bold text-hanok-brown shadow-sm">
                      지난번에 봤어
                    </span>
                  )}
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ opacity: st.focus }}>
                    <i className="belt-spark" style={{ left: -8, top: 18 }} />
                    <i className="belt-spark" style={{ right: -6, top: 6, width: 14, height: 14, animationDelay: ".5s" }} />
                    <i className="belt-spark" style={{ left: 30, top: -10, width: 12, height: 12, animationDelay: "1.1s" }} />
                    <i className="belt-spark" style={{ right: 20, top: 120, animationDelay: "1.5s" }} />
                    <i className="belt-spark" style={{ left: -10, top: 150, width: 13, height: 13, animationDelay: ".8s" }} />
                    <i className="belt-spark" style={{ right: -8, bottom: 36, width: 16, height: 16, animationDelay: "1.8s" }} />
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-0.5 flex items-center justify-center gap-3.5">
          <button type="button" onClick={() => step(-1)} aria-label="이전 카드" className="flex h-11 w-11 items-center justify-center rounded-full border border-hanok-line bg-hanok-sand text-hanok-brown active:scale-95">
            <span aria-hidden="true" className="text-[26px] leading-none">‹</span>
          </button>
          <p className="sr-only" aria-live="polite" data-testid="belt-status">{`${MACHINES[center].name} 카드, ${n}장 중 ${center + 1}번째`}</p>
          <div className="flex items-center" role="group" aria-label="카드 고르기">
            {MACHINES.map((m, i) => (
              <button
                key={m.key}
                type="button"
                aria-current={i === center ? "true" : undefined}
                aria-label={m.name}
                onClick={() => goTo(i)}
                className="flex h-11 items-center px-[3.5px]"
              >
                <span aria-hidden="true" className={`block h-2 rounded-full transition-all duration-300 ${i === center ? "w-[22px] bg-hanok-amber" : "w-2 bg-[#e6c887]"}`} />
              </button>
            ))}
          </div>
          <button type="button" onClick={() => step(1)} aria-label="다음 카드" className="flex h-11 w-11 items-center justify-center rounded-full border border-hanok-line bg-hanok-sand text-hanok-brown active:scale-95">
            <span aria-hidden="true" className="text-[26px] leading-none">›</span>
          </button>
        </div>
      </div>

      {picked && (
        <FriendSheet
          m={picked}
          access={access}
          onClose={() => setPicked(null)}
          onAsk={() => {
            const m = picked;
            setPicked(null);
            onSpin(m.key, m.fortune, m.price ?? FREE_PRICE_LABEL, m.premium);
          }}
        />
      )}
    </>
  );
}

function FriendSheet({ m, access, onClose, onAsk }: { m: MachineCard; access?: PickerAccess; onClose: () => void; onAsk: () => void }) {
  const askRef = useRef<HTMLButtonElement>(null);
  const compat = m.premium === true;
  // 버튼 문구: 비로그인은 로그인이 필요하다는 걸 눌러 보기 전에 알려 주고, 로그인했으면 오늘 무료·뽑기권·조약돌 중 무엇이 쓰일지 보여 줘요.
  const loggedIn = access?.loggedIn === true;
  const askLabel = !loggedIn
    ? compat ? "로그인하고 둘이 보러 가기" : "로그인하고 매일 첫 1회 무료로 보기"
    : compat ? "둘이 보러 가기" : (access?.freeLeft ?? 0) > 0 ? "무료로 물어보기" : (access?.tickets ?? 0) > 0 ? "뽑기권으로 물어보기" : "조약돌 1개로 보기";

  useEffect(() => {
    askRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 운세 카드 영역(main)은 z-10 쌓임 맥락 안이라서, 아래 메뉴보다 위에 뜨도록 창은 body 에 붙여요.
  return createPortal(
    <div className="fixed inset-0 z-[65] flex items-end justify-center" data-no-click-fx>
      <button type="button" aria-label="닫기" onClick={onClose} className="sheet-fade absolute inset-0 bg-[rgba(58,36,18,0.4)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="friend-sheet-title"
        data-testid="friend-sheet"
        className="sheet-up relative w-full max-w-md rounded-t-[30px] bg-hanok-cream px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_rgba(58,36,18,0.2)]"
      >
        <div className="flex items-center justify-between">
          <span aria-hidden="true" className="mx-auto h-[5px] w-11 rounded-full bg-hanok-line" />
          <button type="button" onClick={onClose} aria-label="닫기" className="absolute right-3 top-2 flex h-11 w-11 items-center justify-center text-hanok-muted">
            <Icon name="close" className="text-[22px]" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-3.5">
          <span className="friend-hop relative block h-[96px] w-[96px] shrink-0 overflow-hidden rounded-[22px] bg-hanok-sand">
            <SafeImage src={SCENE[m.key] ?? IMAGES[m.image]} alt={m.friend} className="h-full w-full object-cover" fallback={m.emoji} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id="friend-sheet-title" className="font-cute text-[20px] font-normal text-hanok-ink">{m.name}</h3>
            <p className="mt-1.5 rounded-[4px_18px_18px_18px] bg-hanok-sand px-3.5 py-2.5 text-[15px] leading-relaxed text-hanok-ink [word-break:keep-all]">{m.voice}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-hanok-line bg-hanok-sand px-3.5 py-3">
          <span className="flex items-center gap-2 text-[15px] font-semibold text-hanok-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/coin-500.webp" alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain" />
            {compat ? "1,000원 (조약돌 2개)" : "500원 (조약돌 1개)"}
          </span>
          <span className="text-[12.5px] font-semibold text-hanok-brown">{compat ? "상대 생일도 필요해" : access?.loggedIn && access.freeLeft > 0 ? "오늘 1회 무료" : ""}</span>
        </div>

        {TRIAL_PERIOD && (
          <p data-testid="friend-trial-notice" className="mt-2 text-center text-[11.5px] leading-relaxed text-hanok-muted">
            {TRIAL_NOTICE}
          </p>
        )}

        <button
          ref={askRef}
          type="button"
          data-testid="friend-ask"
          onClick={onAsk}
          className="mt-3.5 h-[54px] w-full rounded-[18px] bg-gradient-to-b from-hanok-amber-light to-hanok-amber font-cute text-[19px] text-hanok-ink shadow-[0_6px_16px_rgba(240,154,43,0.45)] transition active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
        >
          {askLabel}
        </button>
        {!loggedIn && (
          <p data-testid="friend-login-note" className="mt-2 text-center text-[12px] text-hanok-muted">3초면 시작 · 결과는 계정에 저장돼요</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
