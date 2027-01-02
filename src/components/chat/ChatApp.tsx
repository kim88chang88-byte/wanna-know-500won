"use client";

import { MemorySheet } from "@/components/chat/MemoryPanel";
import { endingCostNote, endingOptions } from "@/lib/chatEnding";
import { isLowMood, moodGreeting, readMood } from "@/lib/chatMood";
import { getBrowserStorage as moodStore } from "@/lib/drawCounter";
import { crisisNoticeOn, inputPlaceholder } from "@/lib/crisisNotice";
import { outfitByKey, outfitSrc, type OutfitPick } from "@/lib/outfits";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import PurchaseModal from "@/components/pay/PurchaseModal";
import { roomCharacter } from "@/lib/chatRooms";
import { MSG_MAX, TURN_CAP, type ChatCtx, type ChatKind, type ChatMsg } from "@/lib/chatContext";
import type { RoomMsg } from "@/lib/chatRooms";
import { chunkAnswer, plainAnswer, splitElements, splitMood } from "@/lib/chatMarkup";
import type { ChatMemo } from "@/lib/ai/chatMemo";
import PopularSheet from "@/components/chat/PopularSheet";
import { concernRoom } from "@/lib/concernRooms";
import ProfileSheet from "@/components/chat/ProfileSheet";
import { track } from "@/lib/track";
import AboutSheet from "@/components/chat/AboutSheet";
import type { BirthInput } from "@/lib/saju/types";
import VisualCard from "@/components/chat/VisualCard";
import type { ChatVisual } from "@/lib/ai/chat";
import { STICKER_IDS, stickerAllowed } from "@/lib/ai/stickers";
import { cleanMood } from "@/lib/ai/moods";
import { withCallName } from "@/lib/callNamePref";
import { framesFor, isPhasePose, pickPose, poseScene } from "@/lib/ai/poses";
import { usePoseFrames } from "@/components/chat/usePoseFrames";
import { motionAllowed, readMotionOff, writeMotionOff } from "@/lib/poseMotionPref";
import { getBrowserStorage } from "@/lib/drawCounter";
import { buildIntro, type IntroBubble } from "@/lib/chatIntro";
import { ELEMENT_BOX } from "@/lib/elementColor";
import { ElIconName } from "@/components/ElIcon";
import ElementTile from "@/components/ElementTile";
import TermTip from "@/components/chat/TermTip";
import { splitTerms } from "@/lib/termGloss";
import type { Element } from "@/lib/saju/constants";
import { composeLabel, resolvePersonName, splitLabel } from "@/lib/personName";

/** 상담 중인 "다른 사람": name 은 부를 수 있는 이름·별명(없으면 빈 글), relation 은 관계(부르는 말로 쓰지 않아요), label 은 화면에 보이는 이름 */
type AboutPick = { name: string; relation?: string | null; label: string; birth: BirthInput };
function aboutFromLabel(raw: string | null | undefined, birth: BirthInput): AboutPick {
  const pn = splitLabel(raw);
  return { name: pn.nickname ?? "", relation: pn.relation, label: composeLabel(pn) || "그 사람", birth };
}


const greeting = (kind: ChatKind, who: string): string =>
  kind === "daily"
    ? "안녕! 오늘의 한마디 잘 받았어? 더 궁금한 거 있으면 편하게 물어봐 ❄️"
    : kind === "reading"
      ? `방금 본 풀이, ${who}도 기억하고 있어! 읽다가 더 궁금했던 부분을 편하게 물어봐 ❄️`
      : `두 사람 궁합, ${who}가 다 기억하고 있어! 둘 사이에서 더 궁금한 거 편하게 물어봐 ❄️`;

const CTX_LABEL: Record<ChatKind, { name: string; icon: string }> = {
  daily: { name: "오늘의 한마디", icon: "🌙" },
  reading: { name: "방금 본 풀이", icon: "📜" },
  compat: { name: "두 사람의 궁합 결과", icon: "💞" },
};

/** 질문 추천 칩: 이미 물어본 건 빼고 4개씩 보여 줘요 */
const CHIP_POOL: Record<ChatKind, string[]> = {
  daily: [
    "오늘 조심하면 좋은 게 있을까?",
    "오늘 사람들 사이에서 마음가짐은?",
    "오늘 기분 좋게 보내는 작은 방법은?",
    "오늘 일이나 공부는 어떻게 풀어 가면 좋아?",
    "오늘 점심 뭐 먹을까?",
    "내 사주에 맞는 취미 추천해 줘",
    "오늘 말 한마디 조언을 해 줘",
    "오늘 저녁엔 뭘 하면 좋을까?",
  ],
  reading: [
    "이 풀이에서 가장 중요한 한 가지는 뭐야?",
    "이번 주에 바로 해 볼 일을 알려 줘",
    "내 성향이 이 고민에 어떻게 작용해?",
    "올해 흐름에서 조심할 때는 언제야?",
    "내 사주에 맞는 취미 추천해 줘",
    "오늘 저녁 메뉴 추천해 줘",
    "마음이 불안할 때 어떻게 하면 좋아?",
    "내 장점을 더 살리는 방법이 궁금해",
  ],
  compat: [
    "싸웠을 때 누가 먼저 풀면 좋아?",
    "상대가 서운할 때 어떻게 알아챌 수 있어?",
    "올해 둘이 같이 해 보면 좋은 건?",
    "상대에게 잘 통하는 말투가 뭐야?",
    "우리 둘이 데이트하면 좋은 곳은?",
    "서로 맞춰 가려면 어떤 점을 조심해?",
  ],
};

/** 신년운(2027)에서 들어왔을 때: 올해 대신 2027년 기준 질문 */
const STUDY_CHIPS = [
  "2027년에 조심할 달은 언제야?",
  "상반기랑 하반기 중 언제가 더 좋아?",
  "2027년 첫 달에 해 볼 일은?",
  "2027년 내 장점을 살리는 방법이 궁금해",
  "이번 주에 바로 해 볼 일을 알려 줘",
  "마음이 불안할 때 어떻게 하면 좋아?",
];

/** 신년운에서 들어오면 풀이의 한 줄 결론을 넣어 "기억하고 있다"는 느낌을 줘요 */
function greetingFor(ctx: ChatCtx, who: string): string {
  // 오늘 기분을 골랐다면 그 기분에 맞춘 한 줄이 먼저 나와요. 힘든 기분이면 차분한 인사만 해요.
  const mood = readMood(moodStore())?.level ?? null;
  if (mood !== null) {
    const line = moodGreeting(mood, who);
    return isLowMood(mood) ? line : `${line}\n${greetingBody(ctx, who)}`;
  }
  return greetingBody(ctx, who);
}

function greetingBody(ctx: ChatCtx, who: string): string {
  if (ctx.concern) return `안녕, ${who}야! ${concernRoom(ctx.concern).label} 이야기, 편하게 물어봐. 네 사주로 같이 볼게 ❄️`;
  if (ctx.kind === "reading" && ctx.topic === "study") {
    const head = /한 줄 결론: (.+)/.exec(ctx.summary)?.[1]?.trim();
    if (head && head.length <= 40) return `2027년 신년운 보고 왔구나! "${head}"라고 나왔던 거, 더 궁금한 거 편하게 물어봐 ❄️`;
    return "2027년 신년운 보고 왔구나! 읽다가 더 궁금했던 달이나 흐름을 편하게 물어봐 ❄️";
  }
  return greeting(ctx.kind, who);
}

interface Bubble extends ChatMsg {
  at: number;
  error?: boolean;
  liked?: boolean;
  /** 충전 안내 같은 기록 한 줄 (대화가 아니에요) */
  log?: boolean;
  /** 도리 답에서 이어지는 다음 질문 칩 */
  follow?: string[];
  /** 마음이 힘든 말에 안내만 한 답: 바로 아래에 가벼운 칩을 보여 주지 않아요 */
  quiet?: boolean;
  /** 답 아래에 크게 보여 주는 그림 카드 */
  visual?: ChatVisual | null;
  /** 옷 질문에 붙는 착장 카드 */
  outfit?: OutfitPick | null;
  /** 갈림길 되묻기 답(질문 횟수가 줄지 않았어요) */
  clarify?: boolean;
  /** 답 끝에 붙는 도리 스티커 이름 */
  sticker?: string | null;
  /** 답을 말하는 상담가의 표정 (없으면 평소 표정) */
  mood?: string | null;
  /** 도리가 되물은 질문에 눌러서 답하는 선택지 */
  choices?: string[];
  /** 답 아래 바로가기 버튼 (예: 지도에서 찾기) */
  links?: Array<{ label: string; url: string }>;
  /** 답 앞에 붙는 "도리 메모" 카드 (오늘 일진과 내 사주) */
  memo?: ChatMemo | null;
}

/** 도리은행 500원 조약돌 그림 (글 옆에 작게) */
function CoinIcon() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/images/coin-500.webp" alt="" width={16} height={16} aria-hidden="true" className="mr-0.5 inline-block h-4 w-4 -translate-y-px object-contain align-middle" />;
}

const timeOf = (at: number) => new Date(at).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });

/** **굵게** 를 형광펜 글씨로 바꿔요 */
const PILL_BG: Record<Element, string> = { wood: "#2f9e55", fire: "#e2573a", earth: "#b9822f", metal: "#7d8696", water: "#2c3a8f" };
const PILL_NAME: Record<Element, string> = { wood: "나무", fire: "불", earth: "땅", metal: "쇠", water: "물" };

/** 오행 그림 알약 ([[물]] 표시가 바뀐 모양) */
function ElementPill({ el }: { el: Element }) {
  return (
    <span data-testid="el-pill" className="mx-px inline-flex items-center gap-1 whitespace-nowrap rounded-full py-px pl-0.5 pr-2 align-middle text-[12px] font-extrabold text-white" style={{ background: PILL_BG[el] }}>
      <i aria-hidden="true" className="block h-5 w-5 rounded-full bg-cover bg-center shadow-[0_0_0_1.5px_rgba(255,255,255,0.55)]" style={{ backgroundImage: `url(/images/el-${el}.webp)` }} />
      {PILL_NAME[el]}
    </span>
  );
}

/** 바로 앞 도리 답에 스티커가 있었으면, 이어 묻기일 땐 건너뛰고 AI 가 "새 이야기"라고 표시했을 땐 붙여요 */
function stickerOk(next: Bubble[], newTopic: boolean): boolean {
  const prevDori = [...next.filter((x) => !x.log)].reverse().find((x) => x.role === "dori");
  return stickerAllowed(!!prevDori?.sticker, newTopic);
}

function rich(text: string): ReactNode[] {
  return splitElements(text).flatMap((part, k): ReactNode[] =>
    "el" in part ? [<ElementPill key={`p${k}`} el={part.el as Element} />] : richBold(part.text, k),
  );
}

/** 이름을 부르며 시작하는 강조 문장("지은아, …")은 이름은 보라색 굵게, 문장은 노란 형광펜으로 보여 줘요 */
const NAME_LEAD = /^([가-힣]{1,4}[아야]),\s*(.+)$/s;

function Highlight({ text }: { text: string }) {
  const m = NAME_LEAD.exec(text);
  if (!m) {
    return <mark className="bg-transparent bg-[linear-gradient(transparent_62%,#f3dcff_62%)] font-extrabold text-hanok-brown">{text}</mark>;
  }
  return (
    <span data-testid="name-highlight">
      <b className="font-extrabold text-hanok-brown">{m[1]},</b>{" "}
      <mark className="rounded-[3px] bg-[#ffe9a8] px-[3px] py-px font-bold text-[#2A2140]">{m[2]}</mark>
    </span>
  );
}

function richBold(text: string, k: number): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((t, i) =>
    t.startsWith("**") && t.endsWith("**") && t.length > 4 ? (
      <Highlight key={`${k}-${i}`} text={t.slice(2, -2)} />
    ) : (
      <span key={`${k}-${i}`}>
        {splitTerms(t).map((p, j) => ("term" in p ? <TermTip key={j} term={p.term} /> : <Fragment key={j}>{p.text}</Fragment>))}
      </span>
    ),
  );
}

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/** 코디 카드: 질문한 색에 맞는 착장 이미지 (여러 개면 작은 그림을 눌러 바꿔 봐요) */
function OutfitCard({ pick }: { pick: OutfitPick }) {
  const list = pick.keys.map((k) => outfitByKey(k)).filter((o): o is NonNullable<ReturnType<typeof outfitByKey>> => o !== null);
  const [sel, setSel] = useState(0);
  if (list.length === 0) return null;
  const cur = list[Math.min(sel, list.length - 1)];
  return (
    <figure data-testid="outfit-card" className="mx-auto mt-2 w-full max-w-[300px] rounded-2xl bg-[#fffdf6] p-3 text-center shadow-[0_2px_12px_rgba(0,0,0,0.08)]">
      <p className="mb-2 text-[15px] font-bold text-hanok-ink">이렇게 입어 보면 어때?</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={outfitSrc(cur.key)} alt={cur.name} className="mx-auto w-full max-w-[250px] rounded-[14px]" loading="lazy" />
      <figcaption className="mt-2 text-[13px] font-bold leading-snug text-hanok-ink">{cur.name}</figcaption>
      <p className="mt-0.5 text-[11.5px] text-hanok-muted">{cur.cols} · {cur.mood}</p>
      {!pick.exact && pick.near && <p className="mt-1 text-[11.5px] text-[#7a4fd6]">&lsquo;{pick.fam}&rsquo; 코디는 없어서 비슷한 &lsquo;{pick.near}&rsquo; 계열로 보여 줘</p>}
      {list.length > 1 && (
        <div className="mt-2 flex justify-center gap-2" role="group" aria-label="다른 코디 보기">
          {list.map((o, i) => (
            <button key={o.key} type="button" aria-pressed={i === sel} aria-label={o.name} onClick={() => setSel(i)} className={`overflow-hidden rounded-[10px] border-2 ${i === sel ? "border-[#7a4fd6]" : "border-transparent opacity-75"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={outfitSrc(o.key)} alt="" className="h-[84px] w-[62px] object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-[11px] text-hanok-muted">예시 이미지는 도리가 입혀 본 모습이야. 실제 옷 색은 조금 다를 수 있어.</p>
    </figure>
  );
}

const SKIP_BUY_KEY = "wanna500:chat:skip-buy-ask:v1";

export default function ChatApp({ initialCtx, initialMsgs, onChange, onBack, readOnlyNote = null, onToday, introSeen = false, onIntroSeen, autoAsk = null, onAutoAsked, callName = null, onEditCallName }: { /** 도리가 불러 줄 이름(이용자가 정한 것). 없으면 이름 없이 말해요 */ callName?: string | null; onEditCallName?: () => void; /** 추천 질문을 눌러 들어왔을 때 바로 보낼 질문 */ autoAsk?: string | null; onAutoAsked?: () => void; initialCtx: ChatCtx; initialMsgs: RoomMsg[]; onChange: (msgs: RoomMsg[]) => void; onBack: () => void; /** 지난 날의 오늘의 한마디 방: 읽기만 하고, 이 안내를 입력창 자리에 보여 줘요 */ readOnlyNote?: string | null; onToday?: () => void; /** 소개 말풍선을 이미 본 방이면 true */ introSeen?: boolean; onIntroSeen?: () => void }) {
  const readOnly = readOnlyNote !== null;
  // 이용자가 정한 호칭을 방의 name 으로 실어 보내요(다른 사람 방은 그 사람 이름 그대로)
  const ctx = useMemo<ChatCtx>(() => withCallName(initialCtx, callName), [initialCtx, callName]);
  const character = roomCharacter(ctx);
  const who = character.name;
  const [msgs, setMsgs] = useState<Bubble[]>(initialMsgs);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  /** 사용자가 고른 "다른 사람"(이 대화에서만 쓰고 저장하지 않아요) */
  // 다른 사람의 풀이에서 넘어왔으면 처음부터 그 사람 사주로 상담해요(위 알림 칸에서 내 얘기로 되돌릴 수 있어요)
  const [about, setAbout] = useState<AboutPick | null>(() => (initialCtx.other && initialCtx.birth ? aboutFromLabel(initialCtx.name, initialCtx.birth) : null));
  const [aboutOpen, setAboutOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** 자세 움직임 끄기(이 기기 저장). null 이면 기기의 '동작 줄이기' 설정을 따라요 */
  const [motionOff, setMotionOff] = useState<boolean | null>(null);
  useEffect(() => setMotionOff(readMotionOff(getBrowserStorage())), []);
  const [memOpen, setMemOpen] = useState(false);
  // 질문 속 주인공이 다른 사람이라 시트를 띄운 경우, 고른 뒤 다시 보낼 질문이에요
  const [pendingAsk, setPendingAsk] = useState<{ text: string; who: string } | null>(null);
  // 저장된 내 정보가 없어서 막힌 질문: 생일을 저장하면 이어서 보내요
  const [profileAsk, setProfileAsk] = useState<string | null>(null);
  const [ctxOpen, setCtxOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [cheer, setCheer] = useState<number | null>(null); // 질문 충전 축하 카드 (더해진 개수)
  const [copied, setCopied] = useState<number | null>(null);
  const [typing, setTyping] = useState<{ idx: number; shown: number } | null>(null);
  const [jump, setJump] = useState(false);
  const [histOpen, setHistOpen] = useState(false);
  // "내 사주" 버튼: 처음엔 글자를 펼쳐 보여 주고 3초 뒤 아이콘만 남겨요
  const [sajuWide, setSajuWide] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setSajuWide(false), 3000);
    return () => window.clearTimeout(t);
  }, []);
  /** 장면을 탭한 횟수 (말풍선이 다음 장으로 넘겨요) */
  const [tap, setTap] = useState(0);
  /** 방금 받은 답의 번호: 이 답은 첫 장부터 보여 줘요 */
  const [freshIdx, setFreshIdx] = useState<number | null>(null);
  const [histTab, setHistTab] = useState<"talk" | "saju">("talk");
  const [vh, setVh] = useState<number | null>(null);
  /** 서버가 알려 주는 남은 질문 수 (아직 모르면 null) 와 내 조약돌 수 */
  const [left, setLeft] = useState<number | null>(null);
  const [coins, setCoins] = useState(0);
  const [popOpen, setPopOpen] = useState(false);
  const [buyOpen, setBuyOpen] = useState(false);
  /** "앞으로 묻지 않기": 켜 두면 버튼을 누르는 즉시 조약돌 1개로 5번을 더해요(이 브라우저에만 기억해요) */
  const [skipBuyAsk, setSkipBuyAsk] = useState(false);
  const [rememberSkip, setRememberSkip] = useState(false);
  useEffect(() => {
    try {
      setSkipBuyAsk(window.localStorage.getItem(SKIP_BUY_KEY) === "1");
    } catch {
      /* 저장소가 막혀 있으면 매번 물어봐요 */
    }
  }, []);
  function setSkipPref(on: boolean) {
    setSkipBuyAsk(on);
    try {
      if (on) window.localStorage.setItem(SKIP_BUY_KEY, "1");
      else window.localStorage.removeItem(SKIP_BUY_KEY);
    } catch {
      /* 기억하지 못해도 이번 화면에서는 적용돼요 */
    }
  }
  /** 더하기 버튼: 조약돌이 없으면 바로 충전 창, 묻지 않기를 켰고 조약돌이 있으면 바로 쓰고, 아니면 확인 창을 열어요 */
  function askBuy() {
    // 조약돌이 하나도 없다는 걸 확실히 알면(질문 수를 이미 받아 왔을 때) 확인 창을 거치지 않고 바로 충전 창으로 가요
    if (left !== null && coins === 0) setPayOpen(true);
    else if (skipBuyAsk && coins > 0) void buy();
    else {
      setRememberSkip(false);
      setBuyOpen(true);
    }
  }
  const [buying, setBuying] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  // 사주 소개 말풍선: 처음 여는 방에서는 첫 인사 뒤에 하나씩 이어서 보여 주고, 다 본 뒤에는 방에 "봤다"고 남겨요.
  // 다시 들어오거나 대화가 이미 있는 방에서는 애니메이션 없이 맨 위에 그대로 보여 줘요.
  const intro = useMemo<IntroBubble[]>(() => buildIntro(withCallName(initialCtx, callName)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const seenAtStart = introSeen || initialMsgs.length > 0;
  const [introShown, setIntroShown] = useState(seenAtStart ? intro.length : 0);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const nearBottom = useRef(true);
  /** 질문을 보낸 직후 잠깐은(키보드·입력창 높이가 바뀌는 동안) 무조건 맨 아래에 붙어 있어요 */
  const pinUntil = useRef(0);
  const inflight = useRef(false);
  // 질문 횟수를 다 써서 막힌 질문: 조약돌로 충전하면 그 질문을 자동으로 이어서 보내요
  const blockedQ = useRef<string | null>(null);
  const resendQ = useRef<string | null>(null);
  /** 추천 질문으로 들어와 보낸 질문 (답을 받았는지 익명으로 세는 데만 써요) */
  const autoQ = useRef<string | null>(null);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (intro.length === 0) return;
    if (seenAtStart) {
      if (!introSeen) onIntroSeen?.();
      return;
    }
    if (prefersReducedMotion()) {
      setIntroShown(intro.length);
      onIntroSeen?.();
      return;
    }
    const t = setInterval(() => setIntroShown((n) => (n >= intro.length ? n : n + 1)), 650);
    return () => clearInterval(t);
  }, [intro]); // eslint-disable-line react-hooks/exhaustive-deps

  // 소개가 나오는 도중에 뒤로 가도 다음에는 처음부터 다시 틀지 않고 한 번에 보여 줘요
  useEffect(
    () => () => {
      if (!seenAtStart && intro.length > 0) onIntroSeen?.();
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // 소개를 끝까지 보여 줬으면 한 번만 "봤다"고 알려요
  useEffect(() => {
    if (!seenAtStart && intro.length > 0 && introShown >= intro.length) onIntroSeen?.();
  }, [introShown]); // eslint-disable-line react-hooks/exhaustive-deps

  // 들어오자마자 남은 질문 수와 조약돌 수를 받아 와요
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetch("/api/chat/quota", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx }) })
      .then((r) => (r.ok ? (r.json() as Promise<{ left?: number; coins?: number }>) : null))
      .then((d) => {
        if (!alive || !d) return;
        if (typeof d.left === "number") setLeft(d.left);
        if (typeof d.coins === "number") setCoins(d.coins);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [ready, ctx]);

  // 구매 체험·결제로 조약돌이 들어오면 바로 다시 불러와요. 질문이 다 떨어진 상태라면 "질문 더하기" 창을 이어서 열어요.
  const refreshCoins = useCallback(
    async (offerBuy: boolean) => {
      try {
        const res = await fetch("/api/chat/quota", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx }) });
        const d = res.ok ? ((await res.json()) as { left?: number; coins?: number }) : null;
        if (!d) return;
        if (typeof d.left === "number") setLeft(d.left);
        if (typeof d.coins === "number") {
          setCoins(d.coins);
          if (offerBuy && d.coins > 0 && (d.left ?? 0) <= 0) setBuyOpen(true);
        }
      } catch {
        /* 조약돌 수는 다음에 다시 불러와요 */
      }
    },
    [ctx],
  );
  useEffect(() => {
    const on = () => void refreshCoins(false);
    window.addEventListener("wanna500:coins", on);
    return () => window.removeEventListener("wanna500:coins", on);
  }, [refreshCoins]);

  // 키보드가 올라와도 입력창이 가려지지 않게, 보이는 화면 높이에 맞춰요
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setVh(Math.round(vv.height));
    on();
    vv.addEventListener("resize", on);
    return () => vv.removeEventListener("resize", on);
  }, []);

  useEffect(() => {
    if (!ready) return;
    onChange(msgs.slice(-40));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [msgs, ready]);

  const toBottom = useCallback((smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    nearBottom.current = true;
    setJump(false);
  }, []);

  // 새 내용이 생기면: 아래를 보고 있을 때만 따라가고, 위를 읽는 중이면 "새 답변" 버튼만 보여 줘요
  useLayoutEffect(() => {
    if (!ready) return;
    if (nearBottom.current || Date.now() < pinUntil.current) toBottom(false);
    else setJump(true);
  }, [msgs, busy, typing?.shown, ready, toBottom, vh]);

  // 도리 소개 말풍선이 하나씩 올라올 때도 같은 규칙: 아래를 보고 있으면 따라 내려가요(그림이 늦게 뜨는 경우까지 다시 맞춰요).
  // 사용자가 위로 올려 읽는 중이면 따라가지 않아요.
  useLayoutEffect(() => {
    if (!ready || introShown === 0) return;
    const follow = () => {
      if (nearBottom.current || Date.now() < pinUntil.current) toBottom(false);
    };
    follow();
    const ids = [120, 400].map((ms) => window.setTimeout(follow, ms));
    return () => ids.forEach(clearTimeout);
  }, [introShown, ready, toBottom]);

  // 키보드가 열리고 닫히거나 아래 칩이 사라져 대화창 높이가 바뀌어도, 아래를 보고 있었다면 아래에 붙어 있어요
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (nearBottom.current || Date.now() < pinUntil.current) toBottom(false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [toBottom, ready]);

  // 입력창 높이 자동 조절 (최대 5줄)
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const asked = msgs.filter((m) => m.role === "user" && !m.error).length;
  // 서버 값을 아직 못 받았으면 이 화면에서 센 값으로 보여 줘요
  const leftNow = left ?? Math.max(0, TURN_CAP - asked);
  const chips = useMemo(() => {
    const done = new Set(msgs.filter((m) => m.role === "user").map((m) => m.text));
    // 방금 도리 답에 후속 질문이 있으면 그것부터, 없으면 기본 칩
    const lastMsg = msgs.filter((m) => !m.log).slice(-1)[0];
    if (lastMsg?.role === "dori" && lastMsg.quiet) return [];
    const follow = lastMsg?.role === "dori" && !lastMsg.error ? (lastMsg.follow ?? []).filter((c) => !done.has(c)) : [];
    if (follow.length > 0) return follow.slice(0, 3);
    // 마음을 달래는 답(🤍) 아래에는 기분 전환용 일반 칩을 보이지 않아요 (선택지가 따로 있어요)
    if (lastMsg?.role === "dori" && lastMsg.text.trimStart().startsWith("🤍")) return [];
    const pool = ctx.concern ? concernRoom(ctx.concern).questions : ctx.kind === "reading" && ctx.topic === "study" ? STUDY_CHIPS : CHIP_POOL[ctx.kind];
    return pool.filter((c) => !done.has(c)).slice(0, 4);
  }, [msgs, ctx.kind, ctx.topic, ctx.concern]);
  const typingNow = typing !== null;

  async function send(raw: string, opts: { noAsk?: boolean; about?: AboutPick | null } = {}) {
    const useAbout = opts.about !== undefined ? opts.about : about;
    const text = raw.trim().slice(0, MSG_MAX);
    // 질문이 0번이어도 보내 볼 수 있어요: 서버가 위기 문장은 질문을 쓰지 않고 안내로 답하고, 그 밖의 말은 402 로 돌려보내요
    if (!text || inflight.current) return;
    inflight.current = true;
    setInput("");
    setTyping(null);
    // 실패한 답(오류 말풍선)과 그 질문은 함께 지워요. 답 못 받은 질문이 홀로 남아 대화가 어긋나지 않게요.
    const kept = msgs.filter((m, i) => !m.error && !(m.role === "user" && msgs[i + 1]?.error));
    const next: Bubble[] = [...kept, { role: "user", text, at: Date.now() }];
    setMsgs(next);
    nearBottom.current = true;
    pinUntil.current = Date.now() + 1500;
    setBusy(true);
    // 화면이 다시 그려진 뒤에도 한 번 더(키보드가 접히는 동안 높이가 바뀌는 걸 따라가요)
    for (const ms of [60, 300, 800]) setTimeout(() => toBottom(false), ms);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ctx, ...(useAbout ? { about: { name: useAbout.name, relation: useAbout.relation ?? null, birth: useAbout.birth } } : {}), ...(opts.noAsk ? { noAsk: true } : {}), messages: next.filter((m) => !m.log).map(({ role, text: t }) => ({ role, text: t })) }),
      });
      const data = (await res.json().catch(() => null)) as { answer?: string; followups?: unknown; visual?: ChatVisual | null; outfit?: OutfitPick | null; sticker?: unknown; mood?: unknown; newTopic?: boolean; choices?: unknown; clarify?: boolean; links?: unknown; memo?: ChatMemo | null; safe?: boolean; needSubject?: boolean; who?: string; error?: string; code?: string; left?: number } | null;
      if (res.status === 402 && data?.code === "quota") {
        // 질문을 다 쓴 경우: 방금 보낸 말은 입력창으로 돌려놓고 "조약돌로 더하기" 카드를 보여 줘요
        setLeft(0);
        setMsgs(next.slice(0, -1));
        setInput(text);
        blockedQ.current = text;
        return;
      }
      if (res.status === 404 && data?.code === "no_profile") {
        // 갓 가입해서 저장된 생일이 없어요: 질문은 잠시 빼 두고 생일부터 물어요(질문 횟수는 쓰지 않았어요)
        setMsgs(next.slice(0, -1));
        setProfileAsk(text);
        return;
      }
      if (res.ok && data?.needSubject === true) {
        // 다른 사람 얘기: 질문은 입력창에서 잠시 빼 두고 "누구 사주로 볼까?"를 먼저 물어요(질문 횟수는 쓰지 않았어요)
        if (typeof data.left === "number") setLeft(data.left);
        setMsgs(next.slice(0, -1));
        setPendingAsk({ text, who: typeof data.who === "string" ? data.who : "" });
        setAboutOpen(true);
        return;
      }
      if (!res.ok || !data?.answer) throw new Error(data?.error ?? `${who}가 잠깐 쉬러 갔어. 다시 보내 볼래?`);
      if (typeof data.left === "number") setLeft(data.left);
      else setLeft((l) => (l === null ? null : Math.max(0, l - 1)));
      const all: Bubble[] = [...next, { role: "dori", text: data.answer, at: Date.now(), ...(data.safe === true ? { quiet: true } : {}), follow: Array.isArray(data.followups) ? data.followups.filter((f): f is string => typeof f === "string").slice(0, 3) : undefined, visual: data.visual ?? null, outfit: data.outfit ?? null, ...(cleanMood(data.mood) ? { mood: cleanMood(data.mood) } : typeof data.sticker === "string" && STICKER_IDS.includes(data.sticker) && stickerOk(next, data.newTopic === true) ? { sticker: data.sticker } : {}), ...(data.clarify === true ? { clarify: true } : {}), choices: Array.isArray(data.choices) ? data.choices.filter((c): c is string => typeof c === "string").slice(0, 2) : undefined, memo: data.memo ?? null, links: Array.isArray(data.links) ? (data.links as Array<{ label?: unknown; url?: unknown }>).filter((l): l is { label: string; url: string } => typeof l.label === "string" && typeof l.url === "string" && l.url.startsWith("https://www.google.com/maps/search/")).slice(0, 2) : undefined }];
      setMsgs(all);
      if (autoQ.current === text) {
        autoQ.current = null;
        track("ask_done");
      }
      setFreshIdx(all.length - 1);
      if (!prefersReducedMotion()) setTyping({ idx: all.length - 1, shown: 1 });
      // 이용자가 직접 한 큰 일을 짧은 메모로 남겨요(다른 방에서도 배경으로 써요). 다른 사람 이야기·위기 대화는 서버가 거르고, 실패해도 대화에는 영향이 없어요.
      if (!useAbout && !ctx.other && data.safe !== true) {
        void fetch("/api/chat/memory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx, messages: all.filter((m) => !m.log && !m.error).slice(-6).map(({ role, text: t }) => ({ role, text: t })) }) }).catch(() => undefined);
      }
    } catch (e) {
      setMsgs([...next, { role: "dori", text: e instanceof Error ? e.message : "답을 받지 못했어.", at: Date.now(), error: true }]);
    } finally {
      inflight.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    if (resendQ.current && leftNow > 0 && !busy && !inflight.current) {
      const q = resendQ.current;
      resendQ.current = null;
      void send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftNow]);

  // 추천 질문을 눌러 들어왔으면 한 번만 바로 보내요. 이 방에서 이미 답을 들은 질문이면 횟수를 또 쓰지 않아요.
  useEffect(() => {
    if (!ready || !autoAsk || readOnly) return;
    onAutoAsked?.();
    if (msgs.some((x, i) => x.role === "user" && x.text === autoAsk && msgs[i + 1]?.role === "dori" && !msgs[i + 1]?.error)) {
      flash("아까 물어본 질문이야. 위쪽 📜 기록에서 답을 다시 볼 수 있어.");
      return;
    }
    autoQ.current = autoAsk;
    void send(autoAsk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, autoAsk]);

  function retry() {
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    // 마지막 질문과 실패 안내를 지우고 같은 질문을 다시 보내요
    const idx = msgs.lastIndexOf(lastUser);
    setMsgs(msgs.slice(0, idx));
    void send(lastUser.text);
  }

  function flash(t: string) {
    setNote(t);
    setTimeout(() => setNote(null), 2600);
  }

  async function buy() {
    if (buying) return;
    setBuying(true);
    try {
      const res = await fetch("/api/chat/buy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ctx }) });
      const data = (await res.json().catch(() => null)) as { left?: number; coins?: number; added?: number; error?: string; code?: string } | null;
      if (res.ok && typeof data?.left === "number") {
        setLeft(data.left);
        setCoins(data.coins ?? 0);
        // 막혔던 질문이 입력창에 그대로 있으면 충전 직후 자동으로 보내요
        if (blockedQ.current && input.trim() === blockedQ.current) resendQ.current = blockedQ.current;
        blockedQ.current = null;
        const added = data.added ?? 5;
        setMsgs((m) => [...m, { role: "dori", text: `🪙 조약돌 1개로 질문 ${added}개를 충전했어`, at: Date.now(), log: true }]);
        setCheer(added);
        setTimeout(() => setCheer(null), 4200);
      } else if (data?.code === "no_coin") {
        setCoins(0);
        setPayOpen(true);
      } else {
        flash(data?.error ?? "조약돌을 쓰지 못했어. 잠시 뒤에 다시 시도해 줘.");
      }
    } catch {
      flash("인터넷 연결을 확인해 줘.");
    } finally {
      setBuying(false);
      setBuyOpen(false);
    }
  }

  async function copy(text: string, i: number) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1600);
    } catch {
      flash("복사하지 못했어. 글을 길게 눌러 복사해 줘.");
    }
  }

  /** 보이는 말풍선 전부를 이름 붙인 글로 모아요 (복사·공유용) */
  function transcript(): string {
    const lines = msgs.filter((m) => !m.error && !m.log).map((m) => `${m.role === "user" ? "나" : who}: ${plainAnswer(m.text).replace(/\*\*/g, "")}`);
    return [`[도란톡] ${who}와의 상담`, ...lines].join("\n\n");
  }

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(transcript());
      flash("대화를 복사했어 📋");
    } catch {
      flash("복사하지 못했어.");
    }
  }

  async function shareAll() {
    const text = transcript();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `${who}와의 도유 상담`, text });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    await copyAll();
  }

  const label = ctx.concern ? { name: "고른 고민", icon: "💬" } : CTX_LABEL[ctx.kind];
  // 저장된 요약의 "주제: 성공·재물운"은 카드 이름대로 "성공운"으로 보여줘요 (저장값은 그대로)
  const summaryLines = ctx.summary
    .split("\n")
    .map((l) => l.trim().replace(/^(주제: )성공\s*[·⋅・]\s*재물운$/, "$1성공운"))
    .filter(Boolean);
  // 안내(안전) 답 바로 아래에는 결제 카드를 보이지 않아요
  const lastShown = msgs.filter((m) => !m.log).slice(-1)[0];
  // 힘든 마음 안내(109·112·119)는 그런 신호가 있을 때만 보여요. 서버는 횟수와 상관없이 이런 말을 언제나 안내로 받아요.
  const crisisOn = crisisNoticeOn(msgs, input);
  const afterSafe = lastShown?.role === "dori" && lastShown.quiet === true;
  const showEnd = !readOnly && leftNow === 0 && !busy && !typingNow && !afterSafe;

  // 장면: 마지막으로 말한 쪽의 말풍선만 보여 줘요 (상담가 → 좌측 상단, 이용자 → 우측 하단)
  const sceneIdx = lastShown?.role === "dori" ? msgs.lastIndexOf(lastShown) : -1;
  const sceneMsg = sceneIdx >= 0 ? msgs[sceneIdx] : null;
  const m = sceneMsg;
  const live = sceneIdx >= 0 && typing?.idx === sceneIdx;
  // 답이 다 나온 뒤에만 다음 행동 버튼을 보여요 (마음이 힘든 답·오류·되묻기 답에는 안 보여요)
  const endOpts = m && !live && !busy && !readOnly ? endingOptions({ left: leftNow, quiet: m.quiet, error: m.error, text: m.text, hasChoices: (m.choices?.length ?? 0) > 0 }) : [];
  const prevUser = sceneIdx > 0 ? [...msgs.slice(0, sceneIdx)].reverse().find((x) => x.role === "user" && !x.log) : null;
  // 내 질문 박스: 다음 질문을 보낼 때까지 그대로 남겨요
  const sceneUser = lastShown?.role === "user" ? lastShown : prevUser;
  // 자세: 입력 중=듣는 중, 답 기다리는 중=생각 중, 답이 오면 답의 분위기·밤 시간·작별 인사에 따라 한 번만 바뀌어요.
  // 마음이 힘든 말에 안내한 답이 최근에 있었으면 차분한 자세만 써요.
  const lastUserText = [...msgs].reverse().find((x) => x.role === "user" && !x.log)?.text ?? null;
  const pose = pickPose({
    typing: input.trim().length > 0,
    busy,
    answer: m ? { mood: m.mood, quiet: m.quiet, error: m.error } : null,
    serious: msgs.slice(-8).some((x) => x.role === "dori" && x.quiet === true),
    fresh: msgs.filter((x) => !x.log).length === 0,
    lastUser: lastUserText,
    hour: new Date().getHours(),
  });
  // 자세 그림은 미리 받아 둬서 바뀔 때 깜빡이지 않게 해요(크로스페이드는 SceneArt 가 맡아요)
  const staticScene = poseScene(character.scene, pose);
  useEffect(() => {
    if (staticScene) new window.Image().src = staticScene;
  }, [staticScene]);
  // 미세 애니메이션: 프레임이 있는 자세만 0.2초 간격으로 돌려요. 답 자세는 이번 답에서만 돌고(방금 받은 답일 때만), 끝나면 기본 자세로 돌아가요.
  const phasePose = isPhasePose(pose);
  const motionOn = motionAllowed(motionOff, typeof window !== "undefined" && prefersReducedMotion());
  const freshAnswer = phasePose || !m || Date.now() - m.at < 15000;
  const frames = motionOn ? framesFor(character.scene, pose) : null;
  const anim = usePoseFrames(frames, phasePose ? `phase:${pose}` : `${m?.at ?? "fresh"}:${pose}`, phasePose);
  // 움직이는 자세가 끝났거나(또는 지난 답이면) 기본 자세
  const settledToBase = frames !== null && !phasePose && (anim.done || !freshAnswer);
  const sceneSrc = settledToBase ? character.scene : staticScene;
  return (
    <div
      className="relative mx-auto flex w-full max-w-[34rem] flex-col overflow-hidden bg-hanok-cream"
      style={{ height: vh ? `${vh}px` : "100dvh" }}
    >
      <div
        className="relative min-h-0 flex-1 overflow-hidden bg-[#2a1a0e]"
        data-testid="counselor-scene"
        onClick={(e) => {
          // 버튼·링크·입력 영역을 누른 것은 "다음 장"으로 세지 않아요
          if (e.target instanceof Element && e.target.closest("button, a, input, textarea, [role=menu], [role=dialog]")) return;
          setTap((t) => t + 1);
        }}
      >
        {/* 상담가 그림: 배경은 같은 그림을 흐리게 깔고, 그 위에 정사각형 그림을 그대로 보여 줘요 */}
        <SceneArt src={sceneSrc} alt={`${who} 상담가`} frame={freshAnswer ? anim.frame : null} fading={anim.fading} />

        <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 px-3 pt-3">
          <button type="button" onClick={onBack} aria-label="대화방 목록" className="grid h-9 w-9 place-items-center rounded-full bg-hanok-cream/90 text-xl text-hanok-text shadow active:scale-95">
            ‹
          </button>
          <p className="font-cute whitespace-nowrap rounded-full bg-hanok-cream/90 px-3 py-1.5 text-[13px] text-hanok-ink shadow">{who}와 상담</p>
          <span className="flex-1" />
          {!readOnly && (
            <span data-testid="quota-pill" className="flex items-center gap-1 whitespace-nowrap rounded-full bg-hanok-cream/90 px-2.5 py-1.5 text-[11.5px] font-bold text-hanok-ink shadow">
              {leftNow}번 남음 <CoinIcon /> {coins}
              {leftNow >= 1 && leftNow <= 2 && (
                <button type="button" data-testid="buy-more" aria-label="조약돌 하나로 질문 5번 더 하기" onClick={askBuy} className="ml-0.5 rounded-full bg-[#fff3c9] px-1.5 py-px text-[10.5px] font-extrabold text-[#8a5b00] active:scale-95">
                  +5
                </button>
              )}
            </span>
          )}
          <button type="button" data-testid="history-open" onClick={() => { setHistTab("talk"); setHistOpen(true); }} aria-label="기록" className="grid h-9 w-9 place-items-center rounded-full bg-hanok-cream/90 text-[16px] shadow active:scale-95">
            📜
          </button>
          <div className="relative">
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label="메뉴" aria-expanded={menuOpen} className="grid h-9 w-9 place-items-center rounded-full bg-hanok-cream/90 text-xl leading-none text-hanok-text shadow active:scale-95">
              ⋯
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-10 z-30 min-w-[180px] rounded-xl border border-hanok-line/70 bg-hanok-cream p-1 text-[13px] shadow-lg">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setMemOpen(true);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left font-bold text-hanok-brown hover:bg-hanok-sand"
                >
                  🧠 {who}가 기억하는 것
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setHistTab("saju"); setHistOpen(true); }} className="w-full rounded-lg px-3 py-2 text-left font-bold text-hanok-brown hover:bg-hanok-sand">
                  🔮 내 사주 풀이
                </button>
                {onEditCallName && (
                  <button type="button" role="menuitem" data-testid="call-name-menu" onClick={() => { setMenuOpen(false); onEditCallName(); }} className="w-full rounded-lg px-3 py-2 text-left font-bold text-hanok-brown hover:bg-hanok-sand">
                    🏷️ 불러줄 이름 바꾸기
                  </button>
                )}
                <button type="button" role="menuitem" data-testid="motion-toggle" onClick={() => { const off = motionOn; writeMotionOff(getBrowserStorage(), off); setMotionOff(off); setMenuOpen(false); }} className="w-full rounded-lg px-3 py-2 text-left font-bold text-hanok-brown hover:bg-hanok-sand">
                  🎞️ 자세 움직임 {motionOn ? "끄기" : "켜기"}
                </button>
                {skipBuyAsk && (
                  <button type="button" role="menuitem" data-testid="skip-buy-off" onClick={() => { setMenuOpen(false); setSkipPref(false); }} className="w-full rounded-lg px-3 py-2 text-left text-hanok-muted hover:bg-hanok-sand">
                    조약돌 확인창 다시 켜기
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        {memOpen && <MemorySheet onClose={() => setMemOpen(false)} />}

        {!menuOpen && (
          <button
            type="button"
            data-testid="saju-open"
            onClick={() => { setHistTab("saju"); setHistOpen(true); }}
            aria-label="내 사주 풀이 보기"
            className="absolute right-3 top-14 z-20 flex flex-col items-center gap-0.5 active:scale-95"
          >
            <span className={`flex items-center gap-1 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber p-1 shadow-[0_2px_0_#a8641a] transition-all duration-300 ${sajuWide ? "pr-3" : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/saju-orb.webp" alt="" width={32} height={32} className="h-8 w-8 rounded-full" />
              {sajuWide && <span className="font-cute text-[13px] text-white">내 사주</span>}
            </span>
            {!sajuWide && <span className="font-cute rounded-full bg-hanok-cream/90 px-1.5 py-px text-[10px] text-hanok-ink shadow">내 사주</span>}
          </button>
        )}

        {/* 상담가 말풍선 (좌측 상단) */}
        {(m || !lastShown) && !busy && (
          m ? (
            <CounselorBubble
              key={`d${sceneIdx}`}
              who={who}
              prevQ={null}
              text={m.error ? m.text : splitMood(m.text).rest}
              emoji={m.error ? null : splitMood(m.text).emoji}
              memo={m.memo ?? null}
              fresh={freshIdx === sceneIdx}
              typingOn={live}
              tap={tap}
              onDone={() => setTyping(null)}
              sticker={m.sticker && !m.quiet && !m.error ? `/images/stickers/${character.set}/${m.sticker}.webp` : null}
              error={m.error === true}
              actions={
                m.error ? (
                  <>
                      <span data-testid="abnormal-sticker" className="-rotate-2 whitespace-nowrap rounded-[7px] bg-[#e8590c] px-2.5 py-[3px] text-[11px] font-extrabold text-white shadow">⚠ 비정상 답변</span>
                      <button type="button" onClick={retry} className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800 active:scale-95">
                        ↻ 다시 보내기
                      </button>
                    </>
                ) : (
                  <>
                    <button type="button" onClick={() => void copy(plainAnswer(m.text), sceneIdx)} className="rounded-full border border-hanok-line/70 bg-hanok-cream/70 px-2.5 py-1 text-[11px] text-hanok-muted active:scale-95">
                      {copied === sceneIdx ? "✓ 복사했어" : "📋 복사"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={m.liked === true}
                      onClick={() => setMsgs((all) => all.map((x, k) => (k === sceneIdx ? { ...x, liked: !x.liked } : x)))}
                      className={`rounded-full border px-2.5 py-1 text-[11px] active:scale-95 ${m.liked ? "border-hanok-line bg-hanok-line/50 font-bold text-hanok-brown" : "border-hanok-line/70 bg-hanok-cream/70 text-hanok-muted"}`}
                    >
                      👍 도움 됐어
                    </button>
                  </>
                )
              }
              cards={
                !m.error && (m.visual || m.outfit || (m.links && m.links.length > 0) || (leftNow > 0 && m.choices && m.choices.length === 2) || endOpts.length > 0) ? (
                  <div className="space-y-2">
                    {m.visual && <VisualCard v={m.visual} onAsk={(q) => void send(q)} />}
                    {m.outfit && <OutfitCard pick={m.outfit} />}
                    {m.links && m.links.length > 0 && (
                      <div className="flex flex-wrap gap-1.5" data-testid="reply-links">
                        {m.links.map((l) => (
                          <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-3.5 py-1.5 text-[12.5px] font-extrabold text-hanok-ink shadow-sm active:scale-95">
                            📍 {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                    {endOpts.length > 0 && (
                      <div data-testid="reply-ending" aria-label={`${who}와 다음에 할 일 고르기`}>
                        <div className="flex flex-wrap gap-1.5">
                          {endOpts.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              data-testid={`ending-${o.id}`}
                              onClick={() => (o.ask ? void send(o.ask) : onBack())}
                              className="rounded-full border border-hanok-line bg-hanok-cream px-3.5 py-1.5 text-[12.5px] font-bold text-hanok-brown active:scale-95"
                            >
                              {o.label}
                              <span className="ml-1 text-[10.5px] font-normal text-hanok-muted">{o.cost === 1 ? "· 질문 1번" : "· 안 써"}</span>
                            </button>
                          ))}
                        </div>
                        {leftNow > 0 && <p className="mt-1 text-[10.5px] leading-snug text-hanok-muted" data-testid="ending-cost-note">{endingCostNote(leftNow)}</p>}
                      </div>
                    )}
                    {leftNow > 0 && m.choices && m.choices.length === 2 && (
                      <div className="flex flex-wrap gap-1.5" aria-label={`${who} 질문에 답하기`} data-testid="reply-choices">
                        {m.choices.map((c) => (
                          <button key={c} type="button" onClick={() => void send(c)} className="rounded-full border border-hanok-line bg-hanok-cream px-3.5 py-1.5 text-[12.5px] font-bold text-hanok-brown shadow-sm active:scale-95">
                            {c}
                          </button>
                        ))}
                        {m.clarify && <p className="basis-full text-[10.5px] text-hanok-muted" data-testid="clarify-free">골라 주면 {who}가 이어서 풀어 줄게. 이 되묻기는 질문 횟수에서 빼지 않아.</p>}
                      </div>
                    )}
                  </div>
                ) : null
              }
            />
          ) : (
            <CounselorBubble
              key="greet"
              who={who}
              prevQ={null}
              text={greetingFor(ctx, who)}
              emoji={null}
              memo={null}
              fresh={initialMsgs.length === 0}
              typingOn={initialMsgs.length === 0 && !prefersReducedMotion()}
              tap={tap}
              onDone={() => undefined}
              sticker={`/images/stickers/${character.set}/hello.webp`}
              error={false}
              actions={
                intro.length > 0 ? (
                  <button type="button" onClick={() => { setHistTab("saju"); setHistOpen(true); }} className="rounded-full border border-hanok-amber bg-hanok-cream px-3 py-1 text-[12px] font-extrabold text-hanok-brown active:scale-95">
                    🔮 내 사주 풀이 보기
                  </button>
                ) : null
              }
              cards={null}
            />
          )
        )}

        {/* 상담가가 답을 쓰는 중: 상담가 머리 위에 이름표 말풍선으로 눈에 띄게 */}
        {busy && <ThinkingBubble who={who} scene={character.scene} />}

        {/* 이용자 말풍선 (아래, 화면 폭 가득): 길면 3줄만 보이고 "전체 보기"로 펼쳐요 */}
        {sceneUser && <UserBubble key={`u${msgs.lastIndexOf(sceneUser)}`} text={sceneUser.text} />}

        {showEnd && (
          <section className="absolute inset-x-3 bottom-3 z-20 max-h-[70%] overflow-y-auto rounded-[20px] border border-[#f0dcae] bg-gradient-to-br from-[#fff7e0] to-[#fdefd0] p-4 text-center" aria-label="질문을 모두 사용했어">
            <p className="text-[15px] font-bold text-hanok-ink">{ctx.kind === "daily" || ctx.concern ? "오늘" : "이 방"}의 무료 질문은 여기까지야 🌙</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#6a5a7a]">
              {who}가 더 들여다보고 싶은 얘기가 남았다면,
              <br />
              조약돌 하나로 질문을 5번 더 할 수 있어.
            </p>
            <button type="button" onClick={askBuy} className="mx-auto mt-3 block rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-6 py-2.5 text-sm font-extrabold text-hanok-ink shadow active:scale-[0.98]">
              <CoinIcon /> 조약돌 하나로 5번 더 물어보기
            </button>
            <button type="button" onClick={onBack} className="mt-2 text-xs font-bold text-hanok-brown">
              대화 목록으로
            </button>
            {crisisOn && (
              <p className="mt-3 text-[11px] leading-relaxed text-hanok-muted">마음이 많이 힘들다면 언제든 아래 입력창에 적어도 돼. 지금 당장 도움이 필요하면 자살예방 상담전화 109(24시간)·112·119</p>
            )}
          </section>
        )}
      </div>

      {histOpen && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/45" onClick={() => setHistOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label={`${who}와의 상담 기록`} onClick={(e) => e.stopPropagation()} className="flex max-h-[85dvh] w-full max-w-[34rem] flex-col rounded-t-3xl bg-hanok-cream shadow-xl animate-[sheet-up_.25s_ease_both]">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <b className="font-cute text-[17px] text-hanok-ink">{who}와의 상담</b>
              <button type="button" onClick={() => setHistOpen(false)} aria-label="닫기" className="grid h-8 w-8 place-items-center rounded-full text-lg text-hanok-muted active:scale-95">
                ✕
              </button>
            </div>
            <div className="flex gap-2 px-4 pb-2" role="tablist">
              {([["talk", "💬 대화"], ["saju", "🔮 내 사주 풀이"]] as const).map(([k, t]) => (
                <button key={k} type="button" role="tab" aria-selected={histTab === k} onClick={() => setHistTab(k)} className={`font-cute rounded-full px-3.5 py-1.5 text-[13px] active:scale-95 ${histTab === k ? "bg-hanok-amber text-white" : "border-[1.5px] border-hanok-line text-hanok-brown"}`}>
                  {t}
                </button>
              ))}
            </div>
            {histTab === "talk" && (
              <div className="flex gap-2 px-4 pb-2">
                <button type="button" data-testid="history-copy" onClick={() => void copyAll()} disabled={msgs.filter((x) => !x.log && !x.error).length === 0} className="flex-1 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2 text-[13px] font-extrabold text-hanok-ink shadow active:scale-95 disabled:opacity-40">
                  📋 전체 복사
                </button>
                <button type="button" data-testid="history-share" onClick={() => void shareAll()} disabled={msgs.filter((x) => !x.log && !x.error).length === 0} className="flex-1 rounded-full border-[1.5px] border-hanok-amber bg-hanok-cream py-2 text-[13px] font-extrabold text-hanok-brown active:scale-95 disabled:opacity-40">
                  🔗 공유하기
                </button>
              </div>
            )}
            {note && <p role="status" className="mx-4 mb-1 text-center text-[11.5px] text-hanok-brown">{note}</p>}
            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3.5 pb-[max(16px,env(safe-area-inset-bottom))] pt-1">
              {histTab === "saju" ? (
                <>
                  {summaryLines.length > 0 && (
                    <div className="rounded-2xl border border-hanok-line bg-hanok-sand/60 px-3 py-2 text-xs text-hanok-brown">
                      <b className="font-extrabold">
                        {label.icon} {label.name}
                      </b>
                      를 기억하고 있어
                      <ul className="mt-1 space-y-1 text-[11.5px] leading-relaxed text-hanok-text">
                        {summaryLines.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {intro.slice(0, introShown).map((b, i) => (
                    <IntroRow key={i} b={b} />
                  ))}
                  {summaryLines.length === 0 && intro.length === 0 && <p className="py-8 text-center text-[12.5px] text-hanok-muted">보여 줄 사주 풀이가 아직 없어.</p>}
                </>
              ) : (
                <>
                  <HistBubble who={who} text={greetingFor(ctx, who)} />
                  {msgs.map((x, i) => {
                    if (x.log) return <p key={i} data-testid="chat-log" className="mx-auto w-fit rounded-full bg-hanok-sand px-3 py-1 text-[11.5px] text-hanok-muted">{x.text} · {timeOf(x.at)}</p>;
                    if (x.role === "user") return <HistBubble key={i} me text={x.text} at={x.at} />;
                    return <HistBubble key={i} who={who} text={x.error ? x.text : plainAnswer(splitMood(x.text).rest).replace(/\*\*/g, "")} at={x.error ? undefined : x.at} />;
                  })}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {cheer !== null && (
        <div role="status" data-testid="refill-cheer" className="absolute left-3 right-3 top-3 z-40 flex animate-[cheerIn_.45s_ease-out] items-center gap-3 rounded-2xl bg-hanok-cream px-3.5 py-3 shadow-[0_6px_24px_rgba(0,0,0,0.22)]">
          <span aria-hidden="true" className="text-[26px]">🎉</span>
          <div>
            <b className="block text-[13px] text-hanok-ink">질문 {cheer}개가 충전됐어!</b>
            <span className="text-xs text-hanok-muted">조약돌 1개로 {who}에게 {cheer}번 더 물어볼 수 있어</span>
          </div>
        </div>
      )}
      {note && (
        <p role="status" className="absolute bottom-[8.5rem] left-1/2 z-30 w-max max-w-[88%] -translate-x-1/2 rounded-full bg-hanok-ink/95 px-4 py-2 text-center text-xs text-white shadow-lg">
          {note}
        </p>
      )}

      {!readOnly && leftNow > 0 && !busy && !typingNow && chips.length > 0 && (
        <div className="z-10 flex gap-[7px] overflow-x-auto px-3.5 pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="추천 질문">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => void send(c)} className="shrink-0 whitespace-nowrap rounded-full border border-hanok-line bg-hanok-cream px-3.5 py-2 text-[12.5px] font-semibold text-hanok-brown shadow-sm active:scale-95">
              {c}
            </button>
          ))}
        </div>
      )}

      {readOnly ? (
        <div data-testid="past-daily-note" role="status" className="z-20 border-t border-hanok-line/70 bg-hanok-cream/90 px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 text-center">
          <p className="text-[13px] leading-relaxed text-[#6b5f8f]">{readOnlyNote}</p>
          {onToday && (
            <button type="button" onClick={onToday} className="mt-2.5 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-5 py-2.5 text-sm font-extrabold text-hanok-ink active:scale-95">
              🌙 오늘의 한마디로 이어 묻기
            </button>
          )}
        </div>
      ) : (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        data-no-click-fx=""
        className="z-20 border-t border-hanok-line/70 bg-hanok-cream/90 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 backdrop-blur"
      >
        {about && !readOnly && (
          <div data-testid="about-banner" role="status" className="z-10 mx-1 mb-2 flex items-center gap-1.5 rounded-full border-2 border-hanok-amber bg-hanok-cream py-1 pl-2.5 pr-1.5 text-xs text-hanok-ink shadow-[0_2px_8px_rgba(58,36,18,0.12)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/swap-person.webp" alt="" width={34} height={34} className="h-[34px] w-[34px] shrink-0 select-none" draggable={false} />
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="shrink-0 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-2 py-0.5 text-[10px] font-extrabold text-hanok-ink">다른 사람</span>
              <b className="min-w-0 truncate text-[13px]">{about.label}</b>
              <span className="shrink-0 text-[11px] text-hanok-muted">사주로 상담 중</span>
            </span>
            <button type="button" onClick={() => setAboutOpen(true)} className="shrink-0 rounded-full border border-hanok-line px-2.5 py-1.5 text-[12px] font-bold text-hanok-brown active:scale-95">
              다른 사람으로 바꾸기
            </button>
            <button
              type="button"
              data-testid="about-self"
              aria-label="내 얘기로 되돌아가기"
              title="내 얘기로 되돌아가기"
              onClick={() => {
                setAbout(null);
                setMsgs((m) => [...m, { role: "dori", text: "다시 네 사주로 볼게", at: Date.now(), log: true }]);
              }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-base text-hanok-muted active:scale-95"
            >
              ✕
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          {leftNow > 0 && (
            <button type="button" onClick={() => setPopOpen(true)} aria-label="인기질문 보기" data-testid="popular-open" className="relative flex h-[46px] w-[52px] shrink-0 flex-col items-center justify-center gap-px rounded-2xl border-[1.5px] border-hanok-amber bg-hanok-cream active:scale-95">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.8 4.6 2.4 8.2 3.2 8.8.6.5 4.2 1.4 6.8 1.2-2.6.2-6.2.7-6.8 1.2-.8.6-2.4 4.2-3.2 8.8-.8-4.6-2.4-8.2-3.2-8.8-.6-.5-4.2-1-6.8-1.2 2.6-.2 6.2-.7 6.8-1.2C9.6 10.2 11.2 6.6 12 2z" fill="#d12f45" /></svg>
              <span className="text-[10px] font-extrabold leading-none text-hanok-brown">인기질문</span>
              <i className="absolute -right-1 -top-1.5 rounded-full bg-[#e8485c] px-1 py-px text-[8px] font-bold not-italic leading-none text-white">HOT</i>
            </button>
          )}
          {ctx.kind !== "compat" && !about && (
            <button type="button" data-testid="about-open" onClick={() => setAboutOpen(true)} aria-label="다른 사람 사주로 보기" title="다른 사람 사주로 보기" className="flex h-[46px] w-[52px] shrink-0 flex-col items-center justify-center gap-px rounded-2xl border-[1.5px] border-hanok-amber bg-hanok-cream active:scale-95">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/swap-person-btn.webp" alt="" width={24} height={24} className="h-[22px] w-[22px] select-none" draggable={false} />
              <span className="text-[10px] font-extrabold leading-none text-hanok-brown">다른 사람</span>
            </button>
          )}
          <textarea
            ref={field}
            value={input}
            onChange={(e) => setInput(e.target.value.slice(0, MSG_MAX))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(input);
              }
            }}
            rows={1}
            placeholder={inputPlaceholder({ left: leftNow, who, crisis: crisisOn })}
            aria-label={`${who}에게 보낼 질문`}
            className="max-h-[120px] min-h-[42px] flex-1 resize-none rounded-[22px] border-[1.5px] border-hanok-line bg-hanok-cream px-4 py-[10px] text-[14px] leading-snug outline-none focus:border-hanok-amber disabled:bg-hanok-sand"
          />
          <button
            type="submit"
            aria-label="보내기"
            disabled={busy || !input.trim()}
            className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-hanok-ink shadow-[0_4px_12px_rgba(240,154,43,0.5)] transition active:scale-95 disabled:bg-none disabled:bg-hanok-line disabled:shadow-none"
          >
            <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
              <path d="M3.4 20.4 21 12 3.4 3.6 3.4 10.1 15 12 3.4 13.9z" />
            </svg>
          </button>
        </div>
        {input.length > MSG_MAX - 60 && <p className="mr-2 mt-1 text-right text-[10px] text-hanok-muted">{input.length}/{MSG_MAX}</p>}
      </form>
      )}
      {profileAsk !== null && (
        <ProfileSheet
          onClose={() => {
            setInput(profileAsk);
            setProfileAsk(null);
          }}
          onSaved={() => {
            const q = profileAsk;
            setProfileAsk(null);
            void send(q);
          }}
        />
      )}
      {aboutOpen && (
        <AboutSheet
          who={pendingAsk?.who}
          onClose={() => {
            setAboutOpen(false);
            if (pendingAsk) {
              setInput(pendingAsk.text);
              setPendingAsk(null);
            }
          }}
          onSelf={() => {
            setAboutOpen(false);
            if (pendingAsk) {
              const t = pendingAsk.text;
              setPendingAsk(null);
              void send(t, { noAsk: true });
              return;
            }
            if (about) {
              setAbout(null);
              setMsgs((m) => [...m, { role: "dori", text: "다시 네 사주로 볼게", at: Date.now(), log: true }]);
            }
          }}
          onPick={(p) => {
            const pn = resolvePersonName(p.label, p.relation);
            const picked: AboutPick = { name: p.nickname ?? pn.nickname ?? "", relation: p.relation ?? pn.relation, label: composeLabel(pn) || p.label, birth: p.birth };
            setAbout(picked);
            setAboutOpen(false);
            if (pendingAsk) {
              const t = pendingAsk.text;
              setPendingAsk(null);
              void send(t, { about: picked });
              return;
            }
            setMsgs((m) => [...m, { role: "dori", text: `이제 ${p.label} 사주로 볼게`, at: Date.now(), log: true }]);
            setTimeout(() => field.current?.focus(), 0);
          }}
        />
      )}
      {popOpen && (
        <PopularSheet
          onClose={() => setPopOpen(false)}
          onPick={(q) => {
            setInput(q.slice(0, MSG_MAX));
            setPopOpen(false);
            setTimeout(() => field.current?.focus(), 0);
          }}
        />
      )}
      {buyOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-6" onClick={() => !buying && setBuyOpen(false)}>
          <div role="alertdialog" aria-modal="true" aria-label="조약돌로 질문 더하기" onClick={(e) => e.stopPropagation()} className="w-full max-w-[320px] rounded-2xl bg-hanok-cream px-5 py-5 text-center shadow-xl">
            <p className="text-[15px] font-bold leading-relaxed text-hanok-ink">조약돌 하나로 질문 5개를 더 할까?</p>
            <p className="mt-1 text-xs text-hanok-muted">내 조약돌: {coins}개 {coins === 0 && "· 조약돌이 없어"}</p>
            {coins > 0 && (
              <label data-testid="skip-buy-ask" className="mt-3 flex cursor-pointer items-center justify-center gap-1.5 text-xs text-hanok-muted">
                <input type="checkbox" checked={rememberSkip} onChange={(e) => setRememberSkip(e.target.checked)} className="h-3.5 w-3.5 accent-[#7a4fd6]" />
                앞으로 묻지 않기 <span className="text-[10.5px] text-hanok-muted">(누르면 바로 조약돌 1개 써)</span>
              </label>
            )}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setBuyOpen(false)} disabled={buying} className="flex-1 rounded-full border border-slate-300 bg-hanok-cream py-2.5 text-sm font-bold text-slate-600">
                아니, 괜찮아
              </button>
              {coins === 0 ? (
                <button type="button" onClick={() => { setBuyOpen(false); setPayOpen(true); }} className="flex-1 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-sm font-bold text-hanok-ink">
                  조약돌 사러 갈래
                </button>
              ) : (
                <button type="button" onClick={() => { if (rememberSkip) setSkipPref(true); void buy(); }} disabled={buying} className="flex-1 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-2.5 text-sm font-bold text-hanok-ink disabled:opacity-50">
                  {buying ? "쓰는 중이야…" : "응, 더 해볼래"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {payOpen && <PurchaseModal
          preselect="pack2"
          continueLabel="이어서 질문 더하기"
          onClose={() => {
            setPayOpen(false);
            void refreshCoins(true);
          }}
          onContinue={() => {
            // 결제가 끝나면 "조약돌을 써서 질문 더하기" 확인창으로 바로 이어 가요
            setPayOpen(false);
            void refreshCoins(true);
          }}
        />}
    </div>
  );
}

/** 이름 뒤에 붙는 "가/이" (받침 있으면 "이") */
function gaI(name: string): string {
  const c = name.charCodeAt(name.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return "가";
  return (c - 0xac00) % 28 === 0 ? "가" : "이";
}

/** 상담가 그림에서 머리 꼭대기 높이(그림 맨 위에서 몇 %쯤인지)와 가로 중심. 말풍선을 머리 바로 위에 놓는 데 써요. */
const HEAD_POS: Record<string, { top: number; x: number }> = {
  dori: { top: 0.12, x: 0.46 },
  premium: { top: 0.09, x: 0.56 },
  dragon: { top: 0.06, x: 0.5 },
  fox: { top: 0.09, x: 0.53 },
  panda: { top: 0.1, x: 0.5 },
  rabbit: { top: 0.04, x: 0.5 },
};

/** 상담가가 답을 쓰는 중: 상담가 머리 위에 "OO가 생각 중" 이름표와 점 세 개 말풍선 */
function ThinkingBubble({ who, scene }: { who: string; scene: string }) {
  const key = scene.split("/").pop()?.replace(/\.webp$/, "") ?? "";
  const head = HEAD_POS[key] ?? { top: 0.1, x: 0.5 };
  // 그림은 아래에 붙은 정사각형(SceneArt 와 같은 크기)이에요. 그 위에서 머리 높이만큼 올라가서, 위쪽 단추 줄과는 겹치지 않게 해요.
  const size = "min(100% - 9rem, min(100vw, 34rem))";
  return (
    <div
      className="absolute z-10 -translate-x-1/2 animate-[fadeUp_.3s_ease_both]"
      style={{ left: `calc(50% + (${head.x} - 0.5) * min(100vw, 34rem))`, top: `max(4.6rem, calc(100% - ${size} * ${1 - head.top} - 5rem))` }}
      role="status"
      aria-label={`${who}${gaI(who)} 답을 쓰는 중`}
    >
      <div className="relative rounded-[20px] border border-[#f0dcae] bg-[#fffdf6] px-4 pb-2.5 pt-2 text-center shadow-[0_2px_10px_rgba(120,80,20,0.15)]">
        <p className="font-cute whitespace-nowrap text-[12px] text-hanok-brown">{who}{gaI(who)} 생각 중</p>
        <div className="mt-1 inline-flex gap-1.5">
          {[0, 150, 300].map((d) => (
            <i key={d} className="block h-[8px] w-[8px] rounded-full bg-hanok-amber motion-safe:animate-bounce" style={{ animationDelay: `${d}ms` }} />
          ))}
        </div>
        <span aria-hidden="true" className="absolute -bottom-[10px] left-1/2 h-[15px] w-[15px] -translate-x-1/2 rotate-45 rounded-br-[4px] border-b-[3px] border-r-[3px] border-hanok-brown bg-[#fffdf6]" />
      </div>
    </div>
  );
}

/** 내 질문 박스: 화면 폭 가득. 긴 질문은 3줄만 보여 주고 "전체 보기"를 누르면 펼쳐서(필요하면 스크롤) 다 보여 줘요. */
export function UserBubble({ text }: { text: string }) {
  return (
    <div
      data-testid="user-bubble"
      className="absolute bottom-3 left-[26%] right-3 z-10 max-h-[45%] animate-[fadeUp_.3s_ease_both] overflow-y-auto rounded-[20px_20px_6px_20px] border border-[#f0cf85] bg-[#ffe9b8]/90 px-3.5 py-3 shadow-[0_2px_10px_rgba(120,80,20,0.15)] backdrop-blur-[6px]"
    >
      <p className="font-cute mb-1 text-[12px] text-hanok-brown">나</p>
      <p data-testid="user-bubble-text" className="whitespace-pre-wrap text-[14px] leading-[1.55] text-hanok-ink">{text}</p>
    </div>
  );
}

/** 기록 시트의 말풍선: 장면의 말풍선과 같은 모양 (상담가는 흰색, 나는 노란색) */
function HistBubble({ who, me = false, text, at }: { who?: string; me?: boolean; text: string; at?: number }) {
  return (
    <div className={`flex flex-col ${me ? "items-end" : "items-start"}`}>
      <div className={`max-w-[86%] border px-3 py-2 shadow-[0_1px_4px_rgba(120,80,20,0.08)] text-[13px] leading-[1.55] text-hanok-ink ${me ? "rounded-[18px_18px_5px_18px] border-[#f0cf85] bg-[#ffe9b8]" : "rounded-[5px_18px_18px_18px] border-[#f0dcae] bg-[#fffdf6]"}`}>
        <p className="font-cute mb-0.5 text-[11px] text-hanok-brown">{me ? "나" : who}</p>
        <p className="whitespace-pre-wrap">{text}</p>
      </div>
      {at !== undefined && <span className="mt-0.5 text-[10px] text-hanok-muted">{timeOf(at)}</span>}
    </div>
  );
}

/** 덜 써진 표시를 빼고 눈에 보이는 글자만 남겨요(높이 재기용) */
const plainView = (t: string) => plainAnswer(t).replace(/\*\*/g, "");

/** 글을 박스에 들어가는 만큼씩 나눠요. 단어·**굵게**·[[오행]] 표시 중간에서는 자르지 않아요. */
function paginate(text: string, measure: (s: string) => number, limitFirst: number, limit: number): string[] {
  const pages: string[] = [];
  let rest = text.trim();
  let first = true;
  const balanced = (s: string) => (s.match(/\*\*/g)?.length ?? 0) % 2 === 0 && !/\[\[[^\]]*$/.test(s);
  while (rest) {
    const lim = first ? limitFirst : limit;
    if (measure(rest) <= lim) {
      pages.push(rest);
      break;
    }
    const cuts: number[] = [];
    for (let i = 1; i < rest.length; i++) if (/\s/.test(rest[i]) && balanced(rest.slice(0, i))) cuts.push(i);
    let lo = 0;
    let hi = cuts.length - 1;
    let best = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (measure(rest.slice(0, cuts[mid])) <= lim) {
        best = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    let k = best >= 0 ? cuts[best] : Math.max(1, Math.min(rest.length - 1, 24));
    // 가까운 문장 끝이 있으면 거기서 끊어요
    const head = rest.slice(0, k);
    const m = /[.!?。…]["”')\]]*\s+(?=[^.!?。…]{0,40}$)/.exec(head);
    if (m && m.index + m[0].length > k * 0.6) k = m.index + m[0].length;
    pages.push(rest.slice(0, k).trim());
    rest = rest.slice(k).trim();
    first = false;
  }
  return pages;
}

type BubbleItem = { k: "memo" } | { k: "text"; s: string } | { k: "cards" };

/**
 * 상담가 말풍선: 박스 크기는 고정이고, 긴 글은 박스에 들어가는 만큼씩 장으로 나눠요(스크롤 없음).
 * 글자는 왼쪽에서 오른쪽으로 차오르다 박스가 가득 차면 멈추고, 장면을 탭하면 다음 장으로 넘어가요.
 * 순서: (메모 카드) → 글 장들 → (그림·표·버튼 카드). 복사·도움 버튼은 마지막 글 장에 나와요.
 */
export function CounselorBubble({ who, prevQ, text, emoji, memo, fresh, typingOn, tap, onDone, sticker, error, actions, cards }: { who: string; prevQ: string | null; text: string; emoji: string | null; memo: ChatMemo | null; fresh: boolean; typingOn: boolean; tap: number; onDone: () => void; sticker: string | null; error: boolean; actions: ReactNode; cards: ReactNode }) {
  const [items, setItems] = useState<BubbleItem[] | null>(null);
  const [p, setP] = useState(0);
  const [n, setN] = useState(0);
  const regionRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef(false);
  const tapRef = useRef(tap);

  // 처음 한 번: 박스 크기에 맞춰 장을 나눠요
  useLayoutEffect(() => {
    const region = regionRef.current;
    const meas = measureRef.current;
    if (!region || !meas) return;
    const measure = (s: string) => {
      meas.textContent = plainView(s);
      return meas.offsetHeight;
    };
    const h = region.clientHeight;
    const texts = paginate(text, measure, h - (emoji ? 32 : 0), h);
    const list: BubbleItem[] = [...(memo ? [{ k: "memo" } as const] : []), ...texts.map((s) => ({ k: "text", s }) as const), ...(cards ? [{ k: "cards" } as const] : [])];
    const lastText = list.map((it) => it.k).lastIndexOf("text");
    const start = fresh ? 0 : Math.max(0, lastText);
    setItems(list);
    setP(start);
    const it = list[start];
    setN(typingOn && fresh && it?.k === "text" ? 0 : it?.k === "text" ? it.s.length : 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = items?.[p] ?? null;
  const lastTextIdx = items ? items.map((it) => it.k).lastIndexOf("text") : -1;
  const curLen = cur?.k === "text" ? cur.s.length : 0;
  const typing = cur?.k === "text" && n < curLen;

  // 글자가 차오르는 효과
  useEffect(() => {
    if (!typing) return;
    const step = curLen > 160 ? 3 : 2;
    const id = setTimeout(() => setN((v) => Math.min(curLen, v + step)), 60);
    return () => clearTimeout(id);
  }, [typing, n, curLen]);

  // 마지막 글 장을 다 보여 주면 한 번 알려요(추천 칩·보내기를 다시 열어요)
  useEffect(() => {
    if (!items || doneRef.current) return;
    const atEnd = lastTextIdx < 0 ? true : p >= lastTextIdx && !typing;
    if (atEnd) {
      doneRef.current = true;
      onDone();
    }
  }, [items, p, typing, lastTextIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  const advance = useCallback(() => {
    if (!items) return;
    if (typing) {
      setN(curLen);
      return;
    }
    if (p < items.length - 1) {
      const nx = items[p + 1];
      setP(p + 1);
      setN(nx.k === "text" && !prefersReducedMotion() && fresh ? 0 : nx.k === "text" ? nx.s.length : 0);
    }
  }, [items, typing, curLen, p, fresh]);

  useEffect(() => {
    if (tap === tapRef.current) return;
    tapRef.current = tap;
    advance();
  }, [tap, advance]);

  const total = items?.length ?? 1;
  const multi = total > 1;
  const isCardPage = cur?.k === "cards" || cur?.k === "memo";
  const isLastItem = items ? p >= items.length - 1 : true;
  const onLastText = cur?.k === "text" && p === lastTextIdx && !typing;
  let t = cur?.k === "text" ? cur.s.slice(0, n) : "";
  if (typing && (t.match(/\*\*/g)?.length ?? 0) % 2 === 1) t = t.slice(0, t.lastIndexOf("**"));
  const hint = typing ? null : isLastItem ? null : cur?.k === "text" && p === lastTextIdx && items?.[p + 1]?.k === "cards" ? "▸ 탭하면 카드 보기" : "▾ 탭하면 계속";

  return (
    <div className="absolute left-3 top-[3.75rem] z-10 w-[min(86%,19rem)] animate-[fadeUp_.35s_ease_both]" data-testid="counselor-bubble" role="log" aria-live="polite" aria-label={`${who}의 말`}>
      <div className={`relative flex flex-col overflow-hidden rounded-[6px_20px_20px_20px] border border-[#f0dcae] bg-[#fffdf6]/80 px-3.5 pb-1.5 pt-3 shadow-[0_2px_10px_rgba(120,80,20,0.15)] backdrop-blur-[6px] ${!items ? "h-[min(36dvh,15rem)]" : isCardPage ? "max-h-[62dvh]" : multi ? "h-[min(36dvh,15rem)]" : "max-h-[min(36dvh,15rem)]"}`} style={!items || (multi && !isCardPage) ? { height: "min(36dvh, 15rem)" } : undefined}>
        <div className="flex items-center justify-between">
          <p className="font-cute text-[12px] text-hanok-brown">{who}</p>
          {multi && (
            <span aria-label={`${p + 1}/${total}장`} className="flex gap-[3px]">
              {items!.map((_, i) => (
                <i key={i} className={`block h-[6px] w-[6px] rounded-full ${i === p ? "bg-hanok-brown" : "bg-hanok-line"}`} />
              ))}
            </span>
          )}
        </div>
        {prevQ && <p className="mb-1 truncate text-[10.5px] text-hanok-muted" data-testid="scene-prev-q">↳ 내 질문: {prevQ}</p>}
        <div ref={regionRef} className={`relative min-h-0 flex-1 text-[14px] leading-[1.62] ${error ? "text-amber-800" : "text-hanok-ink"} ${isCardPage ? "overflow-y-auto" : "overflow-hidden"}`}>
          {cur?.k === "memo" && memo && <MemoCard memo={memo} />}
          {cur?.k === "cards" && cards}
          {(cur?.k === "text" || !items) && (
            <>
              {emoji && p === 0 && items && (
                <span data-testid="mood-emoji" aria-hidden="true" className="mb-1 block text-[24px] leading-none">
                  {emoji}
                </span>
              )}
              {items && (
                <p className="whitespace-pre-wrap">
                  {rich(t)}
                  {typing && <span aria-hidden="true" className="ml-px inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-hanok-brown" />}
                </p>
              )}
            </>
          )}
          <div ref={measureRef} aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 w-full whitespace-pre-wrap" />
        </div>
        <div className={`flex items-center justify-between gap-2 pt-1 ${sticker && onLastText ? "min-h-[54px] pr-[58px]" : "min-h-[30px]"}`}>
          <div className="flex flex-wrap items-center gap-1.5">{onLastText ? actions : null}</div>
          {hint && (
            <button type="button" data-testid="bubble-next" onClick={advance} className="shrink-0 whitespace-nowrap rounded-full bg-hanok-brown px-3 py-1 text-[11.5px] font-extrabold text-white shadow-[0_2px_0_#7a4510] motion-safe:animate-[tapBounce_1s_ease-in-out_infinite]">
              {hint}
            </button>
          )}
        </div>
      </div>
      {sticker && onLastText && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={sticker} alt="" data-testid="dori-sticker" className="pointer-events-none absolute bottom-2 right-3 h-[52px] w-auto rotate-3 select-none motion-safe:animate-[betaPop_.3s_ease_both]" draggable={false} />
      )}
    </div>
  );
}

/** 포스트잇 모양 "도리 메모": 오늘 일진과 내 사주가 만나는 모습 (코드로 계산한 값) */
function MemoCard({ memo }: { memo: ChatMemo }) {
  return (
    <div data-testid="chat-memo" className="relative mb-1.5 w-full rounded-[10px] bg-[#fffdf3] px-3.5 pb-3 pt-3.5 shadow-[0_4px_14px_rgba(120,90,10,0.15)]">
      <span aria-hidden="true" className="absolute -top-2 left-1/2 h-4 w-[62px] -translate-x-1/2 -rotate-2 rounded-sm bg-[rgba(250,214,100,0.75)]" />
      <p className="mb-2 text-[11.5px] font-extrabold tracking-[0.02em] text-[#a2761a]">📌 도리 메모 · {memo.title}</p>
      {memo.rows.map(([k, v, hint]) => (
        <div key={k} className="border-b border-dashed border-[#eadfb8] py-[3px] text-[12.5px]">
          <div className="flex justify-between gap-2.5">
            <span className="shrink-0 text-[#8a7a52]">{k}</span>
            <em className="text-right font-extrabold not-italic text-hanok-ink">{v}</em>
          </div>
          {hint && <p data-testid="memo-hint" className="mt-px text-right text-[10.5px] leading-snug text-[#a2956b]">{hint}</p>}
        </div>
      ))}
      <div className="flex justify-between gap-2.5 py-[3px] text-[12.5px]">
        <span className="shrink-0 text-[#8a7a52]">{memo.scoreLabel}</span>
        <em className="text-right font-extrabold not-italic text-hanok-ink">
          {memo.score} · {memo.tone}
        </em>
      </div>
      <div className="h-[7px] overflow-hidden rounded-full bg-[#efe6c2]" role="img" aria-label={`${memo.scoreLabel} ${memo.score}`}>
        <i className="block h-full rounded-full bg-gradient-to-r from-[#f6b73c] to-[#ee8a4a]" style={{ width: `${memo.score}%` }} />
      </div>
      <p className="mt-2.5 border-t border-[#eadfb8] pt-2 text-[12.5px] font-extrabold leading-snug text-[#4a3a1a]">{memo.line}</p>
      <p className="mt-1.5 text-[10.5px] text-[#a2956b]">※ 지수는 흐름의 높낮이를 보는 참고용이야.</p>
    </div>
  );
}

const EL_SEQ: Element[] = ["wood", "fire", "earth", "metal", "water"];

/** 오행 알약 + 가장 많은 기운 한 줄 (결과서의 기둥 아래와 같은 모양) */
function ElementsBubble({ counts }: { counts: Record<Element, number> }) {
  const total = EL_SEQ.reduce((n, e) => n + counts[e], 0);
  const top = EL_SEQ.reduce((m, e) => (counts[e] > counts[m] ? e : m), "wood" as Element);
  const tops = EL_SEQ.filter((e) => counts[e] === counts[top]);
  return (
    <div data-testid="intro-elements">
      <div className="flex flex-wrap items-center gap-1.5">
        {EL_SEQ.map((e) => (
          <span key={e} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${ELEMENT_BOX[e]} ${counts[e] === 0 ? "opacity-40" : ""}`}>
            <ElIconName e={e} /> {counts[e]}
          </span>
        ))}
      </div>
      {total > 0 && counts[top] > 0 && (
        <p className="mt-1.5 text-[12px] font-bold text-hanok-text">
          {tops.length >= 2 ? (
            <>
              {tops.map((e, i) => (
                <span key={e}>
                  {i > 0 && "과 "}
                  <ElIconName e={e} />
                </span>
              ))}
              의 기운이 {tops.length === 2 ? "똑같이 " : ""}가장 많아 (각 {counts[top]}/{total})
            </>
          ) : (
            <>
              <ElIconName e={top} />의 기운이 가장 많아 ({counts[top]}/{total})
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** 첫 인사 뒤에 이어지는 정리 말풍선 (얼굴 자리는 비워 두고 위 말풍선에 이어 붙여요) */
function IntroRow({ b }: { b: IntroBubble }) {
  return (
    <div className="flex items-start gap-2 animate-[fadeUp_.35s_ease_both]">
      <span className="w-9 shrink-0" aria-hidden="true" />
      <div className={`min-w-0 max-w-[82%] rounded-[4px_18px_18px_18px] bg-hanok-cream px-3.5 py-[11px] text-[14px] leading-[1.62] text-hanok-ink shadow-[0_2px_10px_rgba(58,36,18,0.1)] ${b.kind === "pillars" ? "w-[82%]" : ""}`}>
        {b.kind === "text" && <p className="whitespace-pre-wrap">{rich(b.text)}</p>}
        {b.kind === "pillars" && (
          <div data-testid="intro-pillars">
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {b.pillars.map((p) => (
                <div key={p.label} className="space-y-1.5">
                  <div className="leading-tight">
                    <div className={`text-[11px] font-bold ${p.me ? "text-hanok-brown" : "text-hanok-muted"}`}>{p.label}</div>
                    <div className={`text-[10px] ${p.me ? "font-bold text-hanok-brown" : "text-hanok-muted"}`}>{p.hint}</div>
                  </div>
                  <ElementTile ch={p.stem} el={p.stemEl} reading={p.stemKo} label={`${p.label} ${p.stem}${p.branch}`} />
                  <ElementTile ch={p.branch} el={p.branchEl} reading={p.branchKo} label={`${p.label} ${p.stem}${p.branch}`} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-hanok-muted">위 칸은 겉으로 드러나는 기운, 아래 칸은 바탕이 되는 기운이야. 색은 다섯 가지 기운을 뜻해.</p>
          </div>
        )}
        {b.kind === "elements" && <ElementsBubble counts={b.counts} />}
        {b.kind === "pair" && (
          <div data-testid="intro-pair" className="grid grid-cols-2 gap-1.5 text-center">
            {b.people.map((p) => (
              <div key={p.name} className="rounded-xl border border-hanok-line/70 px-2 py-1.5">
                <p className="text-[10.5px] text-hanok-muted">{p.name}의 일주</p>
                <div className="mt-1 flex justify-center gap-1.5">
                  {p.cells.map((c, i) => (
                    <div key={i} className="w-[3.4rem]">
                      <ElementTile ch={c.ch} el={c.el} reading={c.ko} compact sizeClass="text-[28px]" label={`${p.name}의 일주`} />
                    </div>
                  ))}
                </div>
                <p className="mt-1 text-[10px] text-hanok-muted">{p.date}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * 상담가 그림. 표정이 바뀌면 이전 그림은 그대로 두고, 새 그림이 그 위로 천천히 겹쳐지며(약 0.9초) 바뀌어요.
 * (이전 그림을 먼저 지우지 않아서 깜빡이거나 어두운 배경이 비치지 않아요)
 */
export function SceneArt({ src, alt, frame = null, fading = false }: { src: string; alt: string; /** 미세 애니메이션의 지금 프레임(없으면 null) */ frame?: string | null; fading?: boolean }) {
  const [base, setBase] = useState(src);
  const [top, setTop] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (src === base && top === null) return;
    if (src === top) return;
    if (src === base) {
      setTop(null);
      return;
    }
    // 바뀌는 도중에 또 바뀌면 지금 올라오던 그림을 바탕으로 삼고 새로 겹쳐요
    if (top !== null) setBase(top);
    setReady(false);
    setTop(src);
  }, [src, base, top]);
  const done = () => {
    if (top) setBase(top);
    setTop(null);
    setReady(false);
  };
  const bg = "absolute inset-0 h-full w-full scale-125 object-cover blur-xl";
  const fg = "absolute bottom-0 left-1/2 aspect-square h-[min(calc(100%-9rem),min(100vw,34rem))] -translate-x-1/2 select-none object-cover [mask-image:linear-gradient(to_bottom,transparent_0,#000_14%)]";
  const fade = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth > 0) setReady(true);
  };
  const topCls = ready ? "animate-[moodIn_.9s_ease-in-out_both]" : "opacity-0";
  return (
    <>
      <div aria-hidden="true" className="absolute inset-0 opacity-70">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={base} alt="" className={bg} draggable={false} />
        {top && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={top} alt="" className={`${bg} ${topCls}`} draggable={false} />
        )}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={base} alt={alt} data-testid="scene-img" className={fg} draggable={false} />
      {top && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={fade} src={top} alt="" aria-hidden="true" onLoad={() => setReady(true)} onAnimationEnd={done} className={`${fg} ${topCls}`} draggable={false} />
      )}
      {frame && (
        // 프레임은 끊김 없이 바로 바꿔요(0.2초 간격). 끝나면 서서히 사라져요.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={frame} alt="" aria-hidden="true" data-testid="scene-frame" className={`${fg} transition-opacity duration-700 ${fading ? "opacity-0" : "opacity-100"}`} draggable={false} />
      )}
    </>
  );
}
