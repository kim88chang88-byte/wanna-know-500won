"use client";

import { VaultFollowupBubble } from "@/components/landing/VaultFollowupBubble";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useChatEnabled } from "@/components/chat/ChatEntry";
import { saveChatCtx, type ChatCtx } from "@/lib/chatContext";
import { loadRooms, reuseRoomCtx } from "@/lib/chatRooms";
import { track } from "@/lib/track";
import { getBrowserStorage } from "@/lib/drawCounter";
import { markNavSeen, pingNav } from "@/lib/navDots";
import BottomTabs from "@/components/landing/BottomTabs";
import KakaoChannelCard from "@/components/landing/KakaoChannelCard";
import { DoriOnButton, HotSticker } from "@/components/landing/ChatTabSticker";
import LoginButtons from "@/components/landing/LoginButtons";
import { ListSkeleton, LoadError } from "@/components/ListState";
import ManseReport from "@/components/premium/ManseReport";
import { ResultHero } from "@/components/landing/PhotoCard";
import { ReadingCard } from "@/components/landing/ReadingCard";
import CompatStory from "@/components/landing/CompatStory";
import StoryReport from "@/components/landing/StoryReport";
import ShareFullButton from "@/components/landing/ShareFullButton";
import SajuGuide from "@/components/landing/SajuGuide";
import { isStoryReport } from "@/lib/storyHelpers";
import type { VaultSnapshot } from "@/lib/vault";
import MonthCard from "@/components/landing/MonthCard";
import SituationCard from "@/components/landing/SituationCard";
import { monthChartOf } from "@/lib/daily/monthly";
import { isMonthPick } from "@/lib/daily/monthPick";
import { summarizeVault } from "@/lib/vaultStats";
import { ALL_FOLDER, agoLabel, previousOf, filterRows, folderByKey, folderOf, groupByMonth, listFolders } from "@/lib/vaultFolders";

interface Row {
  id: string;
  topic: string;
  premium: boolean;
  title: string;
  summary: string | null;
  created_at: string;
  /** 누구 풀이인지 알 수 있어서 상담실로 이어 갈 수 있어요 (최근 풀이만 알려 줘요) */
  chat?: boolean;
}
interface Detail {
  id: string;
  title: string;
  created_at: string;
  snapshot: VaultSnapshot;
  chat?: ChatCtx | null;
}

type View = { kind: "loading" } | { kind: "login" } | { kind: "error"; message: string } | { kind: "list"; items: Row[] };

/** 저장한 날짜와 시간. 예: 2026년 10월 31일 오후 2:05 */
/** 예전에 저장된 제목 끝의 " · 11월 1일"은 오른쪽 날짜와 겹쳐서 지워요. */
function stripDate(title: string): string {
  return title.replace(/ · \d+월 \d+일$/, "");
}

const PAGE = 20;

/** 뒤로 가기 기록에 남기는 보관함 안의 위치 */
type VaultStep = { folder: string | null; detail?: boolean };
function pushStep(step: VaultStep) {
  window.history.pushState({ vault: step }, "");
}

/** 12월 6일 · 오후 10:50 */
function shortDay(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso)).replace(/(\d+일) /, "$1 · ");
  } catch {
    return "";
  }
}

function day(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
  } catch {
    return "";
  }
}

export default function VaultApp() {
  const [view, setView] = useState<View>({ kind: "loading" });
  const router = useRouter();
  const chatOn = useChatEnabled();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // 보관함을 열었으니 하단 메뉴의 빨간 점을 꺼요
  useEffect(() => {
    markNavSeen(getBrowserStorage(), "vault", new Date());
    pingNav();
  }, []);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [folder, setFolder] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [oldest, setOldest] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  // 휴대폰의 뒤로 가기가 보관함을 벗어나지 않고 열어 둔 풀이·폴더만 닫게 기록을 쌓아요.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { vault?: VaultStep } | null)?.vault;
      setConfirmDelete(false);
      if (!s?.detail) setDetail(null);
      setFolder(s?.folder ?? null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/vault", { cache: "no-store" });
      if (res.status === 401) return setView({ kind: "login" });
      const data = (await res.json().catch(() => null)) as { items?: Row[]; error?: string } | null;
      if (!res.ok || !data?.items) return setView({ kind: "error", message: data?.error ?? "보관함을 불러오지 못했어." });
      setView({ kind: "list", items: data.items });
    } catch {
      setView({ kind: "error", message: "보관함을 불러오지 못했어. 인터넷 연결을 확인해 줘." });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function open(id: string) {
    setOpening(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/vault/${id}`, { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as { item?: Detail; error?: string } | null;
      if (!res.ok || !data?.item) setNotice(data?.error ?? "열지 못했어.");
      else {
        setConfirmDelete(false);
        // 풀이 안에서 "그때 풀이"로 넘어갈 때는 기록을 더 쌓지 않아요.
        if (!detail) pushStep({ folder, detail: true });
        setDetail(data.item);
        window.scrollTo(0, 0);
      }
    } catch {
      setNotice("열지 못했어. 인터넷 연결을 확인해 줘.");
    }
    setOpening(null);
  }

  function goChat(ctx: ChatCtx) {
    track("vault_chat");
    saveChatCtx(reuseRoomCtx(loadRooms(getBrowserStorage()), ctx));
    router.push("/chat");
  }

  /** 목록에서 바로 상담실로: 풀이를 받아 와서 맥락으로 넘겨요 */
  async function askFrom(id: string) {
    setOpening(id);
    setNotice(null);
    try {
      const res = await fetch(`/api/vault/${id}`, { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as { item?: Detail; error?: string } | null;
      if (res.ok && data?.item?.chat) return goChat(data.item.chat);
      setNotice(data?.error ?? "이 풀이는 도란톡으로 이어 가지 못했어.");
    } catch {
      setNotice("열지 못했어. 인터넷 연결을 확인해 줘.");
    }
    setOpening(null);
  }

  async function remove(id: string) {
    try {
      const res = await fetch(`/api/vault/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setConfirmDelete(false);
      setDetail(null);
      window.history.back();
      await load();
    } catch {
      setNotice("지우지 못했어. 잠시 뒤에 다시 시도해 줘.");
    }
  }

  if (detail) {
    const s = detail.snapshot;
    const luxe = s.premium === true;
    // "이번 달 운세"는 저장해 둔 네 기둥으로 같은 카드를 다시 그려요.
    const dailyChart = s.month || s.situation ? monthChartOf(s.report.pillars) : null;
    return (
      <div data-testid="vault-detail" data-no-click-fx="">
        <button type="button" onClick={() => window.history.back()} aria-label="보관함 목록으로" className="grid h-9 w-9 place-items-center rounded-full text-2xl text-hanok-text hover:bg-hanok-sand">
          ‹
        </button>
        {(() => {
          const fm = folderOf({ topic: s.topic, title: detail.title });
          return (
            <div className="mt-1 flex items-center gap-3 rounded-[20px] border border-[#f0dcae] bg-hanok-sand px-4 py-3 shadow-[0_2px_8px_rgba(120,80,20,0.08)]">
              <FolderFace face={fm.face} size={52} />
              <div className="min-w-0">
                <p className="font-cute text-[22px] leading-tight text-hanok-ink">{stripDate(detail.title)}</p>
                <p className="text-xs text-hanok-muted">{day(detail.created_at)}에 저장</p>
              </div>
            </div>
          );
        })()}
        {(() => {
          const rows = view.kind === "list" ? view.items : [];
          const prev = previousOf(rows, detail);
          if (!prev || dailyChart) return null;
          const nowSummary = rows.find((r) => r.id === detail.id)?.summary;
          return (
            <div data-testid="vault-previous" className="mt-2 rounded-[18px] border border-[#f0dcae] bg-[#fffdf6] px-3.5 py-3">
              <p className="text-xs font-bold text-hanok-brown">{agoLabel(prev.created_at)}에 본 같은 주제 풀이</p>
              {prev.summary && <p className="mt-1.5 text-xs leading-relaxed text-hanok-muted">그때: {prev.summary}</p>}
              {nowSummary && <p className="mt-1 text-xs leading-relaxed text-hanok-text">이 풀이: {nowSummary}</p>}
              <button type="button" onClick={() => void open(prev.id)} disabled={opening === prev.id} className="mt-2 text-xs font-bold text-hanok-brown underline underline-offset-2">
                그때 풀이 다시 보기
              </button>
            </div>
          );
        })()}
        {!dailyChart && (
        <ShareFullButton
          className="mt-2"
          report={s.report}
          topic={stripDate(detail.title)}
          reading={{ keyword: s.card?.keyword, total: s.card ? { summary: s.card.summary } : undefined, kkotgeoji: s.kkotgeoji, reason: s.reason, story: s.story, folds: s.folds, heads: s.heads }}
        />
        )}
        {dailyChart && (
          <div className="mt-3">
            {s.month ? <MonthCard chart={dailyChart} monthKey={s.month} chat={null} pick={isMonthPick(s.monthPick) ? s.monthPick : null} /> : s.situation && <SituationCard chart={dailyChart} situation={s.situation.key} dayKey={s.situation.day} chat={null} />}
          </div>
        )}
        {!dailyChart && <div className={luxe ? "mt-3 rounded-3xl border border-[#e6c887]/40 bg-gradient-to-b from-[#1d1a28] via-[#171520] to-[#12101a] p-5 sm:p-6 text-[#f5efe0] shadow-[0_20px_60px_rgba(20,16,34,0.35)]" : "mt-3"}>
        {!(!luxe && isStoryReport(s.report)) && !(luxe && s.report.level === "full" && s.report.book.length > 0) && <ResultHero report={s.report} aiQuote={s.kkotgeoji} luxe={luxe} />}
        {!(luxe && s.report.level === "full" && s.report.book.length > 0) && <div className="mt-4"><SajuGuide dark={luxe} /></div>}
        {s.note && <p className={`mt-4 p-3 rounded-2xl border text-xs leading-relaxed ${luxe ? "bg-white/[0.04] border-[#e6c887]/25 text-[#e8dfca]/80" : "bg-hanok-sand border-hanok-line/70 text-hanok-text"}`}>{s.note}</p>}
        {!luxe && isStoryReport(s.report) && s.report.compat ? (
          <CompatStory report={s.report} intro={null} lastWord={<ResultHero report={s.report} aiQuote={s.report.compat?.ai?.last ?? null} luxe={false} hideLucky />} />
        ) : !luxe && isStoryReport(s.report) ? (
          <StoryReport report={s.report} intro={null} lastWord={<ResultHero report={s.report} aiQuote={s.kkotgeoji} luxe={false} hideLucky />} reading={s.card ? { keyword: s.card.keyword, total: { score: s.card.score, summary: s.card.summary }, indicators: s.card.indicators.map((i) => ({ label: i.label, score: i.score, comment: i.comment })), reason: s.reason ?? undefined, story: s.story ?? undefined, folds: s.folds ?? undefined, heads: s.heads ?? undefined } : null} />
        ) : (
          <>
        {/* 프리미엄 사주서에는 하루짜리 풀이 카드를 넣지 않아 */}
        {!luxe && s.card && (
          <ReadingCard
            reading={{
              keyword: s.card.keyword,
              total: { score: s.card.score, summary: s.card.summary },
              indicators: s.card.indicators.map((i, k) => ({ key: (["love", "money", "mind"] as const)[k] ?? "mind", label: i.label, score: i.score, comment: i.comment, locked: false })),
              reason: s.reason ?? undefined,
            }}
            luxe={luxe}
          />
        )}
        {!luxe && !s.card && s.reason && (
          <div className={`mt-4 p-4 rounded-2xl border text-sm leading-relaxed ${luxe ? "bg-white/[0.03] border-[#e6c887]/25 text-[#efe7d3]" : "bg-hanok-cream border-hanok-line/70 text-hanok-ink"}`}>
            <p className={`text-xs font-semibold mb-1 ${luxe ? "text-[#e6c887]" : "text-hanok-brown"}`}>🔎 도리가 본 이유</p>
            {s.reason}
          </div>
        )}
        <div className="mt-6">
          <ManseReport report={s.report} hideHeadline flush={luxe} finale={luxe && s.report.level === "full" && s.report.book.length > 0 ? <ResultHero report={s.report} aiQuote={s.kkotgeoji} luxe /> : undefined} />
        </div>
          </>
        )}
        </div>}
        {chatOn && detail.chat && (
          <div className="relative mt-[60px]">
            <button type="button" data-testid="vault-detail-chat" onClick={() => goChat(detail.chat!)} className="chat-shine min-h-[48px] w-full rounded-full bg-gradient-to-b from-[#ffc65a] to-[#f09a2b] text-[15px] font-bold text-[#4a2a0c] shadow-[0_6px_16px_rgba(240,154,43,0.45)] active:scale-[0.98]">
              💬 이 풀이로 이어서 묻기
            </button>
            <HotSticker className="-left-1 -top-[17px]" />
            <DoriOnButton className="right-3" onClick={() => goChat(detail.chat!)} />
          </div>
        )}
        {notice && <p role="alert" className="mt-3 text-xs text-hanok-brown">{notice}</p>}
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="mt-6 text-[11px] text-hanok-muted underline underline-offset-2 hover:text-hanok-text">
            이 풀이 보관함에서 지우기
          </button>
        ) : (
          <div role="group" aria-label="풀이 삭제 확인" className="mt-6 rounded-2xl border border-hanok-line bg-hanok-sand p-3 text-center">
            <p className="text-xs font-bold text-hanok-ink">이 풀이를 보관함에서 지울까?</p>
            <p className="mt-1 text-[11px] leading-relaxed text-hanok-text">지우면 되돌릴 수 없어.</p>
            <div className="mt-2.5 flex justify-center gap-2 text-xs font-bold">
              <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-full border border-gray-300 bg-hanok-cream px-4 py-1.5 text-hanok-text">취소</button>
              <button type="button" onClick={() => void remove(detail.id)} className="rounded-full bg-rose-500 px-4 py-1.5 text-white">지우기</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (view.kind === "loading") return <ListSkeleton label="보관함을 불러오는 중" />;
  if (view.kind === "login")
    return (
      <div data-testid="vault-login" className="rounded-2xl border border-hanok-line/70 bg-hanok-cream p-5 text-center">
        <p className="text-sm font-bold text-hanok-ink">로그인하면 보관함을 볼 수 있어</p>
        <p className="mt-1 text-xs text-hanok-muted">로그인한 상태로 본 풀이만 보관함에 저장돼.</p>
        <p className="mt-1 text-xs text-hanok-text">지난 풀이를 다시 보고, 시간 지나 비교하고, 주제별 폴더로 모아 봐.</p>
        <LoginButtons className="mx-auto mt-3 flex max-w-xs flex-col gap-2.5" />
      </div>
    );
  if (view.kind === "error")
    return (
      <LoadError
        message={view.message}
        onRetry={() => {
          setView({ kind: "loading" });
          void load();
        }}
      />
    );

  if (view.items.length === 0)
    return (
      <>
      <div data-testid="vault-empty" className="rounded-2xl border border-hanok-line/70 bg-hanok-cream p-6 text-center text-sm text-hanok-text">
        아직 보관한 풀이가 없어.
        <br />
        풀이를 보고 &lsquo;내 보관함에 저장&rsquo;을 누르면 여기에 모여.
        <p className="mt-2 text-xs text-hanok-muted">주제별 폴더에서 다시 보고, 시간 지나 그때 풀이랑 비교해 봐.</p>
        <div className="mx-auto mt-4 flex max-w-xs flex-col gap-2">
          <a data-testid="vault-empty-draw" href="/#machines" className="rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-3 text-sm font-bold text-hanok-ink active:scale-95 transition-transform">운세 뽑으러 가기</a>
          <a href="/#daily-try" className="text-xs font-bold text-hanok-brown underline underline-offset-2">오늘의 한마디 무료로 받기</a>
        </div>
      </div>
      <div aria-hidden="true" className="h-24 lg:hidden" />
      <BottomTabs page="vault" />
      </>
    );

  const items = view.items;
  const sum = summarizeVault(items, new Date());
  const folders = listFolders(items);
  const searching = q.trim().length > 0;
  const inFolder = folder !== null || searching;
  const fm = folder ? folderByKey(folder) : ALL_FOLDER;
  const shown = inFolder ? filterRows(items, folder ?? "all", q, oldest) : [];
  const pageRows = shown.slice(0, limit);

  function pick(k: string | null) {
    if (k === null) {
      setQ("");
      return window.history.back();
    }
    pushStep({ folder: k });
    setFolder(k);
    setLimit(PAGE);
    setOldest(false);
    setQ("");
  }

  return (
    <div>
      {notice && <p role="alert" className="mb-2 text-xs text-amber-800">{notice}</p>}
      {folder !== null && (
        <>
          <button type="button" onClick={() => pick(null)} aria-label="폴더 목록으로" className="grid h-9 w-9 place-items-center rounded-full text-2xl text-hanok-text hover:bg-hanok-sand">
            ‹
          </button>
          <div data-testid="vault-folder-head" className="mb-3 mt-1 flex items-center gap-3 rounded-[20px] border border-[#f0dcae] bg-hanok-sand px-4 py-3 shadow-[0_2px_8px_rgba(120,80,20,0.08)]">
            <FolderFace face={fm.face} size={52} />
            <div>
              <p className="font-cute text-[22px] leading-tight text-hanok-ink">{fm.name}</p>
              <p className="text-xs text-hanok-muted">{filterRows(items, folder, "", false).length}개</p>
            </div>
          </div>
        </>
      )}
      <label className="mb-3 flex items-center gap-2 rounded-2xl border border-[#f0dcae] bg-[#fffdf6] px-3.5 py-2.5 shadow-[0_2px_8px_rgba(120,80,20,0.08)]">
        <span aria-hidden="true">🔍</span>
        <input
          data-testid="vault-search"
          value={q}
          onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }}
          placeholder={folder ? "이 폴더에서 검색" : "풀이 검색 (예: 건강, 신년)"}
          className="min-w-0 flex-1 bg-transparent text-sm text-hanok-ink outline-none placeholder:text-hanok-muted"
        />
        {searching && (
          <button type="button" aria-label="검색어 지우기" onClick={() => setQ("")} className="text-hanok-muted">✕</button>
        )}
      </label>

      {!inFolder && (
        <>
          <VaultFollowupBubble variant="inline" />
          <div className="mb-2 flex items-baseline justify-between px-1">
            <p className="text-[13px] font-bold text-hanok-ink">주제별 폴더</p>
            <p className="text-[11px] text-hanok-muted">이번 달 {sum.month}개 · 모두 {sum.total}개</p>
          </div>
          <ul data-testid="vault-folders" className="grid grid-cols-3 gap-2.5">
            {[{ meta: ALL_FOLDER, count: sum.total, latest: "최근 순" }, ...folders].map((f) => (
              <li key={f.meta.key}>
                <button
                  type="button"
                  onClick={() => pick(f.meta.key)}
                  className="relative w-full rounded-[18px] border border-[#f0dcae] bg-[#fffdf6] px-1.5 pb-2 pt-2.5 text-center shadow-[0_2px_8px_rgba(120,80,20,0.08)] transition-transform active:translate-y-0.5"
                  style={{ background: f.meta.key === "all" ? "#fdefd0" : undefined }}
                >
                  <span className="absolute -right-1 -top-2 rounded-full px-1.5 text-[11px] font-extrabold text-white" style={{ background: f.meta.color }}>{f.count}</span>
                  <FolderFace face={f.meta.face} />
                  <b className="font-cute block text-[15px] leading-tight text-hanok-ink">{f.meta.name}</b>
                  <span className="text-[11px] text-hanok-muted">{f.latest}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-5 px-1 text-[13px] font-bold text-hanok-ink">최근에 본 풀이</p>
          <ul data-testid="vault-list" className="mt-2 space-y-2.5">
            {filterRows(items, "all", "", false).slice(0, 3).map((it, i) => (
              <RowCard key={it.id} it={it} opening={opening} onOpen={open} onAsk={chatOn && it.chat ? askFrom : undefined} strong={i === 0} />
            ))}
          </ul>
        </>
      )}

      {inFolder && (
        <>
          <div className="mb-3 flex gap-1.5">
            {[{ l: "최신순", v: false }, { l: "오래된 순", v: true }].map((t) => (
              <button key={t.l} type="button" onClick={() => setOldest(t.v)} className={`rounded-full border px-3 py-1 text-xs font-bold ${oldest === t.v ? "border-hanok-brown bg-hanok-brown text-white" : "border-hanok-line bg-[#fffdf6] text-hanok-text"}`}>
                {t.l}
              </button>
            ))}
            {folder === null && <span className="ml-auto self-center text-[11px] text-hanok-muted">검색 결과 {shown.length}개</span>}
          </div>
          {shown.length === 0 ? (
            <p data-testid="vault-nomatch" className="rounded-2xl border border-[#f0dcae] bg-[#fffdf6] p-5 text-center text-sm text-hanok-muted">맞는 풀이가 없어. 다른 말로 찾아봐.</p>
          ) : (
            <div data-testid="vault-list">
              {groupByMonth(pageRows).map((g) => (
                <section key={g.label} className="mb-3">
                  <p className="mb-1.5 px-1 text-[13px] font-bold text-hanok-ink">{g.label}</p>
                  <ul className="space-y-2.5">
                    {g.rows.map((it) => (
                      <RowCard key={it.id} it={it} opening={opening} onOpen={open} dateTitle />
                    ))}
                  </ul>
                </section>
              ))}
              {shown.length > limit && (
                <button type="button" data-testid="vault-more" onClick={() => setLimit((n) => n + PAGE)} className="mt-1 w-full rounded-2xl border border-dashed border-[#e0b96f] py-2.5 text-[13px] font-extrabold text-hanok-brown">
                  더 보기 ({Math.min(PAGE, shown.length - limit)}개 더)
                </button>
              )}
            </div>
          )}
        </>
      )}
      <p className="mt-4 text-center text-[11px] text-hanok-muted">최대 300개까지 보관할 수 있어.</p>
      <KakaoChannelCard place="vault" />
      <div aria-hidden="true" className="h-24 lg:hidden" />
      <BottomTabs page="vault" />
    </div>
  );
}

/** 폴더의 동그란 얼굴 그림 (폴더 타일·풀이 카드에서 같이 써요) */
function FolderFace({ face, size = 66 }: { face: { src: string; pos: string; zoom: number }; size?: number }) {
  return (
    <span aria-hidden="true" className={`block shrink-0 overflow-hidden rounded-full border border-[#f0dcae] ${size === 66 ? "mx-auto mb-1" : ""}`} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={face.src} alt="" draggable={false} className="h-full w-full object-cover" style={{ objectPosition: face.pos, transform: `scale(${face.zoom})`, transformOrigin: face.pos }} />
    </span>
  );
}

function RowCard({ it, opening, onOpen, dateTitle, onAsk, strong }: { /** 상담실로 이어 묻기 (갈 수 있을 때만) */ onAsk?: (id: string) => Promise<void>; /** 맨 위 카드만 호박색 */ strong?: boolean; it: Row; opening: string | null; onOpen: (id: string) => Promise<void>; dateTitle?: boolean }) {
  const f = folderOf(it);
  return (
    <li>
      <button
        type="button"
        onClick={() => void onOpen(it.id)}
        disabled={opening === it.id}
        className="flex w-full items-center gap-3 rounded-[18px] border border-[#f0dcae] bg-[#fffdf6] px-3.5 py-3 text-left shadow-[0_2px_8px_rgba(120,80,20,0.08)] transition-transform active:translate-y-0.5 disabled:opacity-60"
      >
        <FolderFace face={f.face} size={44} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="font-cute text-base text-hanok-ink">{dateTitle ? shortDay(it.created_at) : stripDate(it.title)}</span>
            <span
              className="shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold"
              style={{ color: f.color, background: `color-mix(in srgb, ${f.color} 13%, #fff)`, borderColor: `color-mix(in srgb, ${f.color} 35%, #fff)` }}
            >
              {f.emoji} {stripDate(it.title)}
            </span>
          </span>
          {it.summary && <span className="mt-1 block text-xs leading-relaxed text-hanok-text line-clamp-2">{it.summary}</span>}
          {!dateTitle && <span className="mt-1 block text-[11px] text-hanok-muted">{agoLabel(it.created_at)} · {shortDay(it.created_at)}</span>}
        </span>
      </button>
      {onAsk && (
        <div className="mt-1.5 flex justify-end">
          <button
            type="button"
            data-testid="vault-row-chat"
            disabled={opening === it.id}
            onClick={() => void onAsk(it.id)}
            className={`min-h-[40px] rounded-full border border-[#f0cf85] px-4 text-[13px] font-bold text-[#4a2a0c] active:scale-95 disabled:opacity-60 ${strong ? "bg-gradient-to-b from-[#ffc65a] to-[#f09a2b]" : "bg-[#fffdf6]"}`}
          >
            💬 이 풀이로 이어서 묻기
          </button>
        </div>
      )}
    </li>
  );
}
