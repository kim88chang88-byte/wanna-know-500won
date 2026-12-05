"use client";

import { VaultFollowupBubble } from "@/components/landing/VaultFollowupBubble";
import { useCallback, useEffect, useState } from "react";
import { getBrowserStorage } from "@/lib/drawCounter";
import { markNavSeen, pingNav } from "@/lib/navDots";
import BottomTabs from "@/components/landing/BottomTabs";
import LoginButtons from "@/components/landing/LoginButtons";
import ManseReport from "@/components/premium/ManseReport";
import { ResultHero } from "@/components/landing/PhotoCard";
import { ReadingCard } from "@/components/landing/ReadingCard";
import CompatStory from "@/components/landing/CompatStory";
import StoryReport from "@/components/landing/StoryReport";
import ShareFullButton from "@/components/landing/ShareFullButton";
import SajuGuide from "@/components/landing/SajuGuide";
import { isStoryReport } from "@/lib/storyHelpers";
import type { VaultSnapshot } from "@/lib/vault";
import { summarizeVault } from "@/lib/vaultStats";

interface Row {
  id: string;
  topic: string;
  premium: boolean;
  title: string;
  summary: string | null;
  created_at: string;
}
interface Detail {
  id: string;
  title: string;
  created_at: string;
  snapshot: VaultSnapshot;
}

type View = { kind: "loading" } | { kind: "login" } | { kind: "error"; message: string } | { kind: "list"; items: Row[] };

/** 저장한 날짜와 시간. 예: 2026년 10월 31일 오후 2:05 */
/** 예전에 저장된 제목 끝의 " · 11월 1일"은 오른쪽 날짜와 겹쳐서 지워요. */
function stripDate(title: string): string {
  return title.replace(/ · \d+월 \d+일$/, "");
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
  const [detail, setDetail] = useState<Detail | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // 보관함을 열었으니 하단 메뉴의 빨간 점을 꺼요
  useEffect(() => {
    markNavSeen(getBrowserStorage(), "vault", new Date());
    pingNav();
  }, []);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
      else { setConfirmDelete(false); setDetail(data.item); }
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
      await load();
    } catch {
      setNotice("지우지 못했어. 잠시 뒤에 다시 시도해 줘.");
    }
  }

  if (detail) {
    const s = detail.snapshot;
    const luxe = s.premium === true;
    return (
      <div data-testid="vault-detail" data-no-click-fx="">
        <button type="button" onClick={() => setDetail(null)} className="text-xs font-bold text-hanok-brown underline underline-offset-2">
          ← 보관함 목록
        </button>
        <p className="mt-2 text-xs text-hanok-muted">
          {stripDate(detail.title)} · {day(detail.created_at)}에 저장
        </p>
        <ShareFullButton
          className="mt-2"
          report={s.report}
          topic={stripDate(detail.title)}
          reading={{ keyword: s.card?.keyword, total: s.card ? { summary: s.card.summary } : undefined, kkotgeoji: s.kkotgeoji, reason: s.reason, story: s.story, folds: s.folds, heads: s.heads }}
        />
        <div className={luxe ? "mt-3 rounded-3xl border border-[#e6c887]/40 bg-gradient-to-b from-[#1d1a28] via-[#171520] to-[#12101a] p-5 sm:p-6 text-[#f5efe0] shadow-[0_20px_60px_rgba(20,16,34,0.35)]" : "mt-3"}>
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
        </div>
        {notice && <p role="alert" className="mt-3 text-xs text-hanok-brown">{notice}</p>}
        {!confirmDelete ? (
          <button type="button" onClick={() => setConfirmDelete(true)} className="mt-6 text-[11px] text-hanok-muted underline underline-offset-2 hover:text-hanok-text">
            이 풀이 보관함에서 지우기
          </button>
        ) : (
          <div role="group" aria-label="풀이 삭제 확인" className="mt-6 rounded-2xl border border-hanok-line bg-sky-50 p-3 text-center">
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

  if (view.kind === "loading") return <p className="text-sm text-hanok-muted">불러오는 중…</p>;
  if (view.kind === "login")
    return (
      <div data-testid="vault-login" className="rounded-2xl border border-hanok-line/70 bg-hanok-cream p-5 text-center">
        <p className="text-sm font-bold text-hanok-ink">로그인하면 보관함을 볼 수 있어</p>
        <p className="mt-1 text-xs text-hanok-muted">로그인한 상태로 본 풀이만 보관함에 저장돼.</p>
        <LoginButtons className="mx-auto mt-3 flex max-w-xs flex-col gap-2.5" />
      </div>
    );
  if (view.kind === "error") return <p role="alert" className="rounded-2xl bg-hanok-sand border border-hanok-line p-4 text-sm text-hanok-brown">{view.message}</p>;

  if (view.items.length === 0)
    return (
      <>
      <div data-testid="vault-empty" className="rounded-2xl border border-hanok-line/70 bg-hanok-cream p-6 text-center text-sm text-hanok-text">
        아직 보관한 풀이가 없어.
        <br />
        풀이를 보고 &lsquo;내 보관함에 저장&rsquo;을 누르면 여기에 모여.
        <div className="mt-3">
          <a href="/" className="text-xs font-bold text-hanok-brown underline underline-offset-2">풀이 보러 가기</a>
        </div>
      </div>
      <div aria-hidden="true" className="h-24 lg:hidden" />
      <BottomTabs page="vault" />
      </>
    );

  return (
    <div>
      {notice && <p role="alert" className="mb-2 text-xs text-hanok-brown">{notice}</p>}
      <VaultFollowupBubble variant="inline" />
      <VaultSummaryBar items={view.items} />
      <ul data-testid="vault-list" className="space-y-2.5">
        {view.items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              onClick={() => void open(it.id)}
              disabled={opening === it.id}
              className="w-full text-left rounded-2xl border border-hanok-line/70 bg-hanok-cream p-4 hover:border-hanok-line transition-colors disabled:opacity-60"
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="text-sm font-bold text-hanok-ink">{stripDate(it.title)}</span>
                <span className="text-[11px] text-hanok-muted">{day(it.created_at)}</span>
              </span>
              {it.summary && <span className="mt-1 block text-xs text-hanok-text leading-relaxed line-clamp-2">{it.summary}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[11px] text-hanok-muted">최대 300개까지 보관할 수 있어.</p>
      <div aria-hidden="true" className="h-24 lg:hidden" />
      <BottomTabs page="vault" />
    </div>
  );
}

/** 모은 풀이를 한눈에. 이번 달에 모은 개수와 주제별 개수를 보여 줘요. (부담 주는 목표 없이 모인 것만 알려 줘요) */
function VaultSummaryBar({ items }: { items: Row[] }) {
  const s = summarizeVault(items, new Date());
  return (
    <div data-testid="vault-summary" className="mb-3 rounded-2xl border border-hanok-line/70 bg-hanok-cream px-4 py-3">
      <p className="text-sm font-bold text-hanok-ink">
        {s.month > 0 ? `이번 달 ${s.month}개의 풀이가 모였어 🌱` : "이번 달엔 아직 새 풀이가 없어. 천천히 모아 봐 🌱"}
        <span className="ml-2 text-[11px] font-medium text-hanok-muted">지금까지 모두 {s.total}개</span>
      </p>
      {s.byTopic.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-1.5">
          {s.byTopic.map((t) => (
            <span key={t.name} className="rounded-full bg-hanok-sand px-2.5 py-0.5 text-[11px] font-bold text-hanok-brown">
              {t.name} {t.n}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
