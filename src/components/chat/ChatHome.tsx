"use client";

import { FREE_ALL_LINE } from "@/lib/freeRules";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { VaultFollowupBubble } from "@/components/landing/VaultFollowupBubble";
import ChatApp from "@/components/chat/ChatApp";
import BottomTabs from "@/components/landing/BottomTabs";
import { markNavSeen, pingNav } from "@/lib/navDots";
import SafeImage from "@/components/landing/SafeImage";
import { CHAT_CTX_KEY, CHAT_LOG_KEY, readChatCtx, takeChatAsk, takeChatHello, takePreselect } from "@/lib/chatContext";
import ConcernPicker from "@/components/chat/ConcernPicker";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { followupHello } from "@/lib/chatFollowup";
import { concernSummary, type ConcernRoomKey } from "@/lib/concernRooms";
import { track } from "@/lib/track";
import CallNameSheet from "@/components/chat/CallNameSheet";
import { readCallName, wasAskedCallName, writeCallName } from "@/lib/callNamePref";
import type { BirthInput } from "@/lib/saju/types";
import { pullRooms, pushRooms, mergeRooms, readSynced, sameRooms, writeSynced } from "@/lib/chatRoomsSync";
import { dayChip, isStaleDaily, leftLabel, loadRooms, removeRoom, roomCharacter, roomColor, saveRooms, upsertRoom, withMsgs, type ChatRoom, type RoomMsg } from "@/lib/chatRooms";
import { getBrowserStorage } from "@/lib/drawCounter";
import MemoryFooter from "@/components/chat/MemoryPanel";
import MoodCheckin from "@/components/chat/MoodCheckin";
import YesterdayCard from "@/components/chat/YesterdayCard";
import { closeYesterday, pickYesterday, yesterdayHello } from "@/lib/chatYesterday";
import KakaoChannelCard from "@/components/landing/KakaoChannelCard";

/** 도유 상담실 첫 화면: 대화방 목록. 결과서에서 넘어오면 그 풀이의 방으로 바로 들어가요. */
function whenLabel(at: number, now = new Date()): string {
  const d = new Date(at);
  const day = (x: Date) => Math.floor(new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime() / 86_400_000);
  const diff = day(now) - day(d);
  if (diff <= 0) return d.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
  if (diff === 1) return "어제";
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function lastText(r: ChatRoom): string {
  const m = [...r.msgs].reverse().find((x) => !x.error && !x.log);
  return m ? m.text.replace(/\*\*/g, "").replace(/\[\[([^\]]*)\]\]/g, "$1").replace(/^\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}]*\s*/u, "").replace(/\s+/g, " ") : "아직 나눈 말이 없어";
}

export default function ChatHome() {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  /** 추천 질문을 눌러 들어왔으면, 방이 열리자마자 보낼 질문 */
  const [autoAsk, setAutoAsk] = useState<string | null>(null);
  /** 서버에서 대화방을 받아 왔으면 true (서버 보관이 켜져 있다는 뜻) */
  const [cloud, setCloud] = useState(false);
  const [, setLeft] = useState<number | null>(null);
  const [roomLeft, setRoomLeft] = useState<Record<string, number>>({});
  const [delId, setDelId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [hideTick, setHideTick] = useState(0);
  /** 도리가 불러 줄 이름(이 기기에 저장). 정하지 않았으면 null */
  const [callName, setCallName] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const chatOn = useChatEnabled();
  const router = useRouter();
  /** 로그인하지 않은 채 주소로 들어왔으면 true: 상담실은 로그인해야 쓸 수 있어서 홈의 로그인 창으로 보내요 */
  const [guest, setGuest] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch("/api/chat", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ loggedIn?: boolean }>) : null))
      .then((d) => {
        if (!alive || d?.loggedIn !== false) return;
        setGuest(true);
        router.replace("/?chatLogin=1");
      })
      .catch(() => {
        /* 확인하지 못하면 그대로 둬요. 상담 API 가 로그인을 다시 확인해요 */
      });
    return () => {
      alive = false;
    };
  }, [router]);
  const ref = useRef<ChatRoom[]>([]);

  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty = useRef(false);
  /** 서버에서 대화방을 한 번 받아 온 뒤에만 서버로 보내요. (못 받았는데 보내면 서버의 기존 방이 지워질 수 있어서) */
  const pulled = useRef(false);

  /** 로그인한 회원이면 바뀐 대화방을 서버에도 한 부 두어요 (잠깐 모아서 한 번에) */
  const flush = (keepalive = false) => {
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    void pushRooms(ref.current, keepalive).then((ok) => {
      if (ok) writeSynced(getBrowserStorage(), Date.now());
      else dirty.current = true;
    });
  };
  const schedulePush = () => {
    if (!pulled.current) return;
    dirty.current = true;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => flush(), 1200);
  };

  const commit = (next: ChatRoom[]) => {
    ref.current = next;
    setRooms(next);
    saveRooms(getBrowserStorage(), next);
    schedulePush();
  };

  // 화면을 떠나거나 숨길 때 아직 못 보낸 대화를 서둘러 보내요
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      flush(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    void (async () => {
      let list = loadRooms(getBrowserStorage());
      // 로그인한 회원이면 서버의 대화방과 합쳐요 (다른 기기·다시 로그인한 뒤에도 이어져요). 느리면 이 기기 것만 먼저 써요.
      const server = await pullRooms();
      if (!alive) return;
      let needPush = false;
      if (server) {
        pulled.current = true;
        setCloud(true);
        const merged = mergeRooms(list, server, readSynced(getBrowserStorage()));
        needPush = !sameRooms(merged, server);
        list = merged;
        saveRooms(getBrowserStorage(), list);
        if (!needPush) writeSynced(getBrowserStorage(), Date.now());
      }
      const c = readChatCtx();
      const ask = takeChatAsk();
      const hello = takeChatHello();
      if (c) {
        // 결과서·오늘 카드에서 넘어왔어요: 그 풀이의 방을 만들거나 이어서 열어요
        const r = upsertRoom(list, c);
        list = r.rooms;
        // 홈의 안부 카드로 왔으면 상담가가 먼저 안부를 물어요
        const opened = hello ? list.find((x) => x.id === r.id) : undefined;
        if (opened) list = withMsgs(list, r.id, [...opened.msgs, followupHello(opened)]);
        saveRooms(getBrowserStorage(), list);
        needPush = needPush || server !== null;
        try {
          sessionStorage.removeItem(CHAT_CTX_KEY);
          sessionStorage.removeItem(CHAT_LOG_KEY);
        } catch {
          /* 무시 */
        }
        setAutoAsk(ask);
        setOpen(r.id);
      }
      ref.current = list;
      setRooms(list);
      setReady(true);
      if (needPush) schedulePush();
      // 상담실을 열었으니 하단 메뉴의 빨간 점을 꺼요
      markNavSeen(getBrowserStorage(), "chat", new Date());
      // 불러 줄 이름: 저장된 게 있으면 쓰고, 한 번도 안 물어봤고 목록 화면이면 처음 한 번 물어요
      const st = getBrowserStorage();
      setCallName(readCallName(st));
      if (!c && !wasAskedCallName(st) && !readCallName(st)) setNameOpen(true);
      pingNav();
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 목록에서는 오늘 남은 무료 질문 수를 보여 줘요
  useEffect(() => {
    if (!ready || open) return;
    let alive = true;
    fetch("/api/chat/quota", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx: { kind: "daily", summary: "" }, ctxs: ref.current.slice(0, 10).map((r) => r.ctx) }) })
      .then((r) => (r.ok ? (r.json() as Promise<{ left?: number; lefts?: Array<number | null> }>) : null))
      .then((d) => {
        if (!alive || !d) return;
        if (typeof d.left === "number") setLeft(d.left);
        if (Array.isArray(d.lefts)) {
          const m: Record<string, number> = {};
          ref.current.slice(0, 10).forEach((r, i) => {
            const v = d.lefts?.[i];
            if (typeof v === "number") m[r.id] = v;
          });
          setRoomLeft(m);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [ready, open]);

  useEffect(() => {
    if (!delId) return;
    const t = setTimeout(() => setDelId(null), 3000);
    return () => clearTimeout(t);
  }, [delId]);

  // 밸런스게임에서 넘어왔으면 고른 고민 방을 바로 열어요(한 번만). 훅은 아래 early return 보다 위에 둬야 해요(방이 열릴 때 React #300 방지)
  const preDone = useRef(false);
  useEffect(() => {
    if (!ready || !chatOn || open || preDone.current) return;
    preDone.current = true;
    const pre = takePreselect();
    if (pre) void startConcern(pre.key, pre.ask);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, chatOn, open]);

  const saveCallName = (name: string | null) => {
    writeCallName(getBrowserStorage(), name);
    setCallName(name);
    setNameOpen(false);
  };
  const nameSheet = nameOpen ? <CallNameSheet current={callName} onSave={saveCallName} onClose={() => { writeCallName(getBrowserStorage(), callName); setNameOpen(false); }} /> : null;

  const room = open ? rooms.find((r) => r.id === open) : undefined;
  // 어제 이어보기 카드: 이 기기에 이미 있는 대화방만 봐요 (숨기기를 누르면 hideTick 이 바뀌어 다시 골라요)
  const yRoom = ready && !open ? (hideTick >= 0 ? pickYesterday(rooms, getBrowserStorage()) : null) : null;
  if (room) {
    return (
      <>
      <ChatApp
        key={room.id}
        initialCtx={room.ctx}
        callName={callName}
        onEditCallName={() => setNameOpen(true)}
        initialMsgs={room.msgs}
        onChange={(msgs: RoomMsg[]) => commit(withMsgs(ref.current, room.id, msgs))}
        autoAsk={autoAsk}
        onAutoAsked={() => setAutoAsk(null)}
        onBack={() => setOpen(null)}
        readOnlyNote={isStaleDaily(room) ? "지난 날의 대화라 읽기만 할 수 있어. 오늘 이야기는 오늘의 한마디 방에서 이어서 물어봐 🌙" : null}
        onToday={() => void startDaily()}
        introSeen={room.introSeen === true}
        onIntroSeen={() => commit(ref.current.map((r) => (r.id === room.id && !r.introSeen ? { ...r, introSeen: true } : r)))}
      />
      {nameSheet}
      </>
    );
  }

  /** 저장된 내 정보: 첫 화면에서 사주 기둥을 보여 주는 데 써요. (못 받아도 그냥 시작해요) */
  async function myBirth(): Promise<BirthInput | null> {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const d = res.ok ? ((await res.json()) as { profile?: BirthInput | null }) : null;
      return d?.profile ?? null;
    } catch {
      return null;
    }
  }

  /** 고민과 질문을 골랐어요: 그 고민의 방을 열고 질문을 바로 보내요 */
  async function startConcern(key: ConcernRoomKey, question: string | null) {
    if (starting) return;
    setStarting(true);
    // question 이 null 이면 "직접 물어보기": 질문을 보내지 않고 방만 열어요(입력창에 자유롭게 쓰면 그때부터 횟수가 줄어요)
    track(question === null ? "concern_free" : "concern_ask");
    const birth = await myBirth();
    const r = upsertRoom(ref.current, { kind: "reading", concern: key, summary: concernSummary(key), ...(birth ? { birth } : {}) });
    commit(r.rooms);
    setAutoAsk(question);
    setOpen(r.id);
    setStarting(false);
  }

  async function startDaily() {
    if (starting) return;
    setStarting(true);
    const birth = await myBirth();
    const r = upsertRoom(ref.current, { kind: "daily", summary: "", ...(birth ? { birth } : {}) });
    commit(r.rooms);
    setOpen(r.id);
    setStarting(false);
  }

  if (guest) {
    return (
      <div data-testid="chat-login-gate" role="status" className="mx-auto flex min-h-[100dvh] w-full max-w-[34rem] flex-col items-center justify-center gap-2 bg-gradient-to-b from-hanok-cream to-[#fbe9c9] px-6 text-center text-sm text-hanok-muted">
        <b className="text-hanok-ink">도란톡은 로그인하고 이용할 수 있어 ❄️</b>
        <span>로그인 화면으로 이동할게…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[34rem] flex-col bg-gradient-to-b from-hanok-cream to-[#fbe9c9] pb-28 lg:pb-0">
      <header className="px-3 pt-2.5">
        <Link href="/" aria-label="처음으로" className="grid h-9 w-9 place-items-center rounded-full text-xl text-hanok-text hover:bg-hanok-sand">
          ‹
        </Link>
        <div className="relative mt-1 overflow-hidden rounded-[20px] border border-[#f0dcae] bg-[#2a1a0e] shadow-[0_2px_8px_rgba(120,80,20,0.12)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/counselors/group.webp" alt="" className="block h-auto w-full" />
          {/* 5명 얼굴은 그대로 두고, 글씨는 아래 나무 탁자 쪽에만 어둡게 깔아 가독성 확보 */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2a1a0e]/95 from-20% to-transparent px-4 pb-2.5 pt-7 text-white">
            <p className="font-cute text-[22px] leading-tight">도란톡</p>
            <p className="mt-0.5 text-[12px] text-white/90">동물 상담가와 마주 앉아 이야기해</p>
            <p className="mt-1 text-[10.5px] text-white/75">🔒 {cloud ? "대화는 30일 동안 보관돼" : "대화는 이 기기에만 저장돼"}</p>
          </div>
        </div>
      </header>

      <VaultFollowupBubble variant="chat" />

      <MoodCheckin />
      {ready && (
        <YesterdayCard
          room={yRoom}
          onOpen={(r) => {
            // 같은 방 기록이 그대로 남아 있어서, 도리가 먼저 안부를 물으면 어제 맥락이 이어져요
            commit(withMsgs(ref.current, r.id, [...r.msgs, yesterdayHello(r)]));
            setOpen(r.id);
          }}
          onHide={(r) => {
            closeYesterday(getBrowserStorage(), r);
            setHideTick((n) => n + 1);
          }}
        />
      )}

      {ready && chatOn && <ConcernPicker disabled={starting} onAsk={(k, q) => void startConcern(k, q)} />}
      {ready && chatOn && (
        <button type="button" data-testid="call-name-open" onClick={() => setNameOpen(true)} className="mx-auto mt-2 flex min-h-[36px] items-center gap-1 rounded-full border border-[#f0dcae] bg-[#fffdf6] px-3 text-[12px] text-hanok-muted active:scale-95">
          <span aria-hidden="true">🏷️</span> 불러줄 이름: <b className="text-hanok-brown">{callName ?? "정하지 않음"}</b> <span className="underline underline-offset-2">바꾸기</span>
        </button>
      )}

      {ready && chatOn && <ConcernPicker disabled={starting} onAsk={(k, q) => void startConcern(k, q)} onFree={(k) => void startConcern(k, null)} />}

      <details data-testid="chat-free-hint" className="mx-4 mt-3 text-[12px] leading-relaxed text-hanok-muted">
        <summary className="cursor-pointer py-1">
          💬 <b className="text-hanok-brown">남은 질문은 방마다 따로 보여.</b> <span className="underline underline-offset-4">무료 횟수</span>
        </summary>
        <span className="block text-[11px]">{FREE_ALL_LINE}</span>
      </details>

      {ready && rooms.length === 0 && chatOn ? (
        <button type="button" onClick={() => void startDaily()} className="mx-auto mt-2 min-h-[44px] px-4 text-[13px] font-bold text-hanok-brown underline underline-offset-4">
          오늘의 한마디로 가볍게 시작하기
        </button>
      ) : ready && rooms.length === 0 ? (
        <div className="m-auto flex flex-col items-center gap-3 px-6 py-16 text-center text-sm text-hanok-muted">
          <SafeImage src="/images/dori/think.webp" alt="" className="h-[150px] w-auto object-contain drop-shadow-[0_8px_8px_rgba(58,36,18,0.15)]" fallback="🦦" fallbackClass="text-6xl" />
          <b className="text-hanok-ink">아직 나눈 대화가 없어</b>
          <span className="leading-relaxed">
            풀이를 본 뒤 &ldquo;도리에게 이어서 묻기&rdquo;를 누르거나,
            <br />
            오늘의 한마디로 가볍게 시작해 봐.
          </span>
          <button type="button" onClick={() => void startDaily()} className="rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-5 py-3 text-sm font-extrabold text-hanok-ink">
            오늘의 한마디로 시작하기
          </button>
        </div>
      ) : (
        <div className="mt-3 flex-1">
          <ul className="grid grid-cols-3 gap-2 px-3">
            {rooms.map((r) => (
              <li key={r.id} data-testid="room-card" className="relative flex flex-col overflow-hidden rounded-[14px] border border-[#f0dcae] bg-[#fffdf6] shadow-[0_2px_8px_rgba(120,80,20,0.08)]">
                <button type="button" onClick={() => setOpen(r.id)} className="flex min-w-0 flex-1 flex-col text-left active:scale-[0.98]">
                  <span className="relative block aspect-square w-full overflow-hidden bg-hanok-sand">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={roomCharacter(r.ctx).scene} alt="" loading="lazy" className="h-full w-full object-cover" draggable={false} />
                    <span className="absolute left-1 top-1 z-10 max-w-[58%] truncate rounded-full px-1.5 py-px text-[10px] font-extrabold text-white shadow" style={{ background: roomColor(r.ctx) }}>
                      {r.ctx.kind === "daily" ? dayChip(r.day) : r.chip}
                    </span>
                    {roomLeft[r.id] !== undefined && !isStaleDaily(r) && (
                      <span
                        data-testid="room-left"
                        aria-label={leftLabel(r.ctx, roomLeft[r.id])}
                        className={`absolute right-1 top-1 z-10 whitespace-nowrap rounded-full bg-white px-1.5 py-px text-[10px] font-extrabold shadow ${roomLeft[r.id] === 0 ? "text-hanok-muted" : roomLeft[r.id] <= 2 ? "text-amber-700" : "text-hanok-brown"}`}
                      >
                        ❄️{roomLeft[r.id]}번
                      </span>
                    )}
                    <span data-testid="room-last" className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-1.5 pb-1 pt-5 text-[10px] leading-[1.3] text-white ${r.msgs.length === 0 ? "opacity-70" : ""}`}>
                      <span className="line-clamp-2">{lastText(r)}</span>
                    </span>
                  </span>
                  <span className="flex min-w-0 items-baseline justify-between gap-1 px-1.5 pb-1 pt-1">
                    <span className="font-cute min-w-0 truncate text-[12.5px] text-hanok-ink">{roomCharacter(r.ctx).name}</span>
                    {r.msgs.length > 0 && <span className="shrink-0 whitespace-nowrap text-[9.5px] text-hanok-muted">{whenLabel(r.updatedAt)}</span>}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`${r.title} 대화방 나가기`}
                  onClick={() => {
                    if (delId === r.id) {
                      commit(removeRoom(ref.current, r.id));
                      // 이 방에서 나온 "도리가 기억하는 것"도 함께 지워요
                      void fetch("/api/chat/memory", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: r.id }) }).catch(() => undefined);
                      setDelId(null);
                    } else setDelId(r.id);
                  }}
                  className={`flex items-center justify-center gap-0.5 border-t border-hanok-line/70 py-1 text-[10px] ${delId === r.id ? "bg-hanok-err-bg font-bold text-hanok-err" : "text-hanok-muted"}`}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <path d="M16 17l5-5-5-5" />
                    <path d="M21 12H9" />
                  </svg>
                  {delId === r.id ? "정말?" : "나가기"}
                </button>
              </li>
            ))}
          </ul>
          {delId && (
            <p data-testid="room-leave-note" role="status" className="mx-3.5 mt-2 text-center text-[11.5px] leading-snug text-hanok-err">
              한 번 더 누르면 이 방의 대화만 지워져. 남은 질문과 조약돌은 그대로야.
            </p>
          )}
          {/* 오늘 날짜의 한마디 방이 목록에 없을 때만 시작 버튼을 보여 줘요. (오늘 날짜 방이 있으면 위 카드가 그 방이에요. 지난 날 방은 읽기만 할 수 있어요) */}
          {!rooms.some((r) => r.ctx.kind === "daily" && !isStaleDaily(r)) && (
            <button type="button" onClick={() => void startDaily()} className="mx-3.5 mb-6 mt-3 w-[calc(100%-1.75rem)] rounded-2xl border-[1.5px] border-dashed border-hanok-line py-3 text-sm font-extrabold text-hanok-brown">
              ＋ 오늘의 한마디로 상담하기
            </button>
          )}
          {rooms.some((r) => r.ctx.kind === "daily") && (
            <p data-testid="daily-keep-note" className="mx-4 mb-6 mt-3 text-center text-[11.5px] leading-snug text-hanok-muted">오늘의 한마디 대화는 날짜별로 따로 쌓이고, 7일이 지나면 자동으로 정리돼.</p>
          )}
        </div>
      )}
      {cloud && <MemoryFooter />}
      {!open && ready && <div className="px-4 pb-24"><KakaoChannelCard place="chat" /></div>}
      {nameSheet}
      <BottomTabs page="chat" />
    </div>
  );
}
