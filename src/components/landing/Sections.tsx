import Icon from "@/components/Icon";
import Link from "next/link";
import HideOnScrollHeader from "./HideOnScrollHeader";
import type React from "react";
import { SERVICE_NAME } from "@/lib/siteInfo";
import BusinessInfo from "@/components/legal/BusinessInfo";
import type { AuthUser } from "./useAuth";
import { FAQ_ITEMS } from "./faq";
import { PREMIUM_CARDS } from "./data";
import { MachineMenuButton } from "./MenuButton";
import FriendPicker, { type PickerAccess } from "./FriendPicker";
import type { StampView } from "./useStamps";
import { KAKAO_CHANNEL_URL } from "./KakaoChannelCard";
import { track } from "@/lib/track";
import HeroMotion from "./HeroMotion";
import { IMAGES, LOGO_IMAGE } from "./images";
import FreeCountdown from "./FreeCountdown";
import WalletBar, { type WalletValues } from "./WalletBar";
import BrandLink from "./BrandLink";
import DoriIcon from "./DoriIcon";
import ReviewsSection from "./ReviewsSection";
import { PREMIUM_PACK_SHORT } from "@/lib/priceCopy";
import { PREMIUM_PRICE_LABEL, TRIAL_PERIOD, TRIAL_PRICE_NOTE } from "@/lib/trialNotice";
import ShareSiteBar from "./ShareSiteBar";

export type SpinHandler = (key: string, fortune: string, price: string, premium?: boolean) => void;

interface SpinProps {
  onSpin: SpinHandler;
}

/** 카드 모서리에 비스듬히 붙는 "HOT" 스티커. (카드는 relative 여야 해요) */
function Sticker({ text, testId }: { text: string; testId?: string }) {
  const isNew = text === "NEW";
  return (
    <div
      data-testid={testId}
      className={`absolute -top-2.5 -right-2 flex items-center gap-0.5 px-2 sm:px-2.5 py-0.5 rounded-full text-white font-sans font-black tracking-wide text-[11px] sm:text-xs leading-tight ${isNew ? "bg-gradient-to-r from-hanok-amber to-hanok-brown shadow-[0_2px_6px_rgba(168,100,26,0.4)]" : "bg-gradient-to-r from-hanok-err to-hanok-brown shadow-[0_2px_6px_rgba(168,65,42,0.4)]"} ring-2 ring-white z-10 whitespace-nowrap pointer-events-none`}
    >
      <span aria-hidden="true">{isNew ? "✨" : "🔥"}</span>
      {text}
    </div>
  );
}

/** 카드를 키보드(Enter·Space)로도 열 수 있게 해요. */
function activateOnKey(e: React.KeyboardEvent, run: () => void) {
  if (e.target !== e.currentTarget) return;
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    run();
  }
}

/* ------------------------------------------------------------------ 헤더 */

/** 닉네임의 첫 글자. 이모지처럼 글자 하나가 두 칸을 차지하는 문자도 깨지지 않게 Array.from 으로 나눠요. */
export function firstGlyph(nickname: string | null | undefined): string {
  return Array.from((nickname ?? "").trim())[0] ?? "❄️";
}

export function Header({ onOpenLogin, user = null, bubble = null, strip = null }: { onOpenLogin: () => void; user?: AuthUser | null; bubble?: React.ReactNode; strip?: React.ReactNode }) {
  return (
    <>
      <HideOnScrollHeader className="sticky top-0 z-40 bg-hanok-cream/[0.98] backdrop-blur-sm border-b border-hanok-line/80 shadow-[0_2px_15px_rgba(58,36,18,0.08)]">
        <div className="max-w-[34rem] lg:max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-2 sm:gap-3">
          {/* 왼쪽 위: 로고 */}
          <div className="flex flex-col items-start gap-1 min-w-0">
            <BrandLink />
          </div>

          {/* 오른쪽 위: 로그인 전에는 "로그인" 버튼, 로그인 후에는 닉네임(마이페이지) + "?" 안내 메뉴 + 햄버거(자판기) 메뉴. 둘 다 같은 창(로그인/내 정보)을 열어 */}
          <div className="relative shrink-0 flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={onOpenLogin}
              type="button"
              aria-haspopup="dialog"
              data-testid="mypage-button"
              data-logged-in={user ? "true" : "false"}
              aria-label={user ? `${user.nickname ? `${user.nickname}님` : "회원님"} 로그인됨 · 내 정보 보기` : undefined}
              className={`group relative flex items-center gap-1.5 sm:gap-2 rounded-full border transition-all text-left shadow-sm ${
                user
                  ? "p-0.5 bg-emerald-50 hover:bg-emerald-100/70 border-emerald-300/70"
                  : "p-1 pr-2.5 sm:px-3.5 sm:py-1.5 bg-hanok-ink hover:bg-hanok-text border-hanok-ink text-hanok-cream"
              }`}
            >
              <div
                className={`relative w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full bg-hanok-cream flex items-center justify-center group-hover:scale-105 transition-transform ${
                  user ? "text-emerald-700 font-bold text-sm sm:h-9 sm:w-9" : "text-hanok-brown"
                }`}
              >
                {user ? (
                  <span aria-hidden="true">{firstGlyph(user.nickname)}</span>
                ) : (
                  <Icon name="person" className="text-[20px]" />
                )}
                {user && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white"
                  />
                )}
              </div>
              {user ? (
                // 로그인된 상태는 동그란 아바타(머리글자 + 초록 점)만 보여요. 닉네임은 화면 낭독기용으로만 남겨 둬요.
                <span data-testid="mypage-name" className="sr-only">
                  {user.nickname ? `${user.nickname}님` : "회원님"} 로그인됨
                </span>
              ) : (
                // 로그인 전에는 작은 화면에서도 "로그인" 글자가 보이게 해요
                <div>
                  <span data-testid="login-label" className="block text-xs font-bold text-white leading-tight">
                    로그인
                  </span>
                  <span className="hidden sm:block text-[10px] text-hanok-line leading-tight">카카오·구글·네이버</span>
                </div>
              )}
            </button>
            <MachineMenuButton />
            {bubble}
          </div>
        </div>
        {/* 로고 줄 아래에 같이 고정되는 줄: 방문자 수 + 내 지갑 */}
        {strip}
      </HideOnScrollHeader>

    </>
  );
}

/* ------------------------------------------------------------------ 히어로 */

/** 로고 줄 아래에 같이 고정되는 한 줄: 방문자 수(왼쪽) + 내 조약돌·무료 뽑기(오른쪽, 로그인한 회원만). 둘 다 없으면 아무것도 안 그려요. */
export function HeaderStrip({ visitors = null, wallet = null, onBuy }: { visitors?: { today: number; total: number } | null; wallet?: WalletValues | null; onBuy?: () => void }) {
  if (!visitors && !wallet) return null;
  return (
    <div data-testid="header-strip" className="border-t border-hanok-line/60 bg-hanok-sand/95">
      <div className="max-w-[34rem] lg:max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-2">
        {visitors ? (
          <div data-testid="visitors" className="inline-flex items-center gap-1.5 rounded-full bg-hanok-cream/90 border border-hanok-line/80 px-3 py-1 text-xs text-hanok-muted shadow-sm shrink-0">
            <span>
              <b className="font-bold text-hanok-brown">Today</b> <span data-testid="visitors-today">{visitors.today.toLocaleString("ko-KR")}</span>
              <span className="hidden min-[400px]:inline">명</span>
            </span>
            <span aria-hidden="true" className="h-3 w-px bg-hanok-line" />
            <span>
              <b className="font-bold text-hanok-text">Total</b> <span data-testid="visitors-total">{visitors.total.toLocaleString("ko-KR")}</span>
              <span className="hidden min-[400px]:inline">명</span>
            </span>
          </div>
        ) : (
          <span />
        )}
        {wallet && <WalletBar {...wallet} onBuy={onBuy} />}
      </div>
    </div>
  );
}

export function HeroSection({ stamp = null, tickets = 0, wallet = null, onRefill }: { stamp?: StampView | null; tickets?: number; wallet?: WalletValues | null; onRefill?: () => void }) {
  return (
    <section className="text-left mb-3">
      {wallet && (stamp || tickets > 0) && (
        <div className="mt-1 flex justify-end">
          <div data-testid="stamp-strip" role="img" aria-label={`${stamp?.text ?? ""}${tickets > 0 ? ` · 보너스 뽑기 ${tickets}장, 무료 소진 후 자동 사용` : ""}`} className="flex items-center gap-1.5 rounded-full border border-hanok-line bg-hanok-cream py-[3px] pl-2.5 pr-2 text-[11px] font-extrabold leading-none text-hanok-brown">
            <span>출석</span>
            {stamp &&
              Array.from({ length: 3 }, (_, i) => (
                <span key={i} data-testid={i < stamp.filled ? "stamp-dot-on" : "stamp-dot-off"} aria-hidden="true" className={i < stamp.filled ? "flex h-4 w-4 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#e4574a,#b32b22)] text-[8px] font-black text-white shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.35),0_1px_2px_rgba(0,0,0,0.25)]" : "h-4 w-4 rounded-full border-[1.5px] border-dashed border-[#d9b97a]"}>
                  {i < stamp.filled ? "도" : null}
                </span>
              ))}
            <span data-testid={tickets > 0 ? "ticket-badge" : undefined} aria-hidden="true" className={tickets > 0 ? "text-rose-600" : "opacity-40 grayscale"}>
              🎟{tickets > 0 ? tickets : ""}
            </span>
          </div>
        </div>
      )}
      {wallet && wallet.free - tickets > 0 && (
        <p className="mt-1 text-right text-[11px] font-bold leading-tight text-hanok-brown">
          <span data-testid="free-today" className="whitespace-nowrap">🎁 오늘 무료 뽑기 1회 남았어</span>
        </p>
      )}
      {wallet && stamp?.onSave && (
        <p className="text-right">
          <button type="button" data-testid="stamp-save" onClick={stamp.onSave} className="inline-block py-1.5 text-[11px] text-hanok-muted underline underline-offset-4">
            도장 받은 날짜를 내 계정에 저장하기
          </button>
        </p>
      )}
      {wallet && wallet.free <= 0 ? (
        // 무료 뽑기를 다 썼을 때: 다음 충전(한국 시간 00시)까지 남은 시간
        <>
          <FreeCountdown onElapsed={onRefill} />
          <p className="text-right">
            <a href={KAKAO_CHANNEL_URL} onClick={() => track("kakao_add")} target="_blank" rel="noopener noreferrer" data-testid="kakao-channel" className="inline-block py-1.5 text-[11.5px] font-bold text-hanok-brown underline underline-offset-4">
              카카오톡에서 도유사주 채널 추가하기
            </a>
          </p>
        </>
      ) : (
        wallet && wallet.pearls + wallet.pebbles > 0 && (
          <p data-testid="coin-note" className="mt-1 text-right text-[11px] leading-tight text-hanok-muted">
            {tickets > 0 ? "그다음 조약돌이 자동으로 쓰여" : "무료 뽑기를 다 쓰면 조약돌이 자동으로 쓰여"}
          </p>
        )
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ 수달 도사 소개 */

const HERO_POSTER = "/images/hero-motion-poster.webp";

export function ShowcaseSection() {
  // 대문: 액자 없이 화면 가로 끝까지. 같은 그림을 흐리게 깔아 배경처럼 보이게 하고, 위아래는 페이지 색으로 이어요.
  const fade = "linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)";
  return (
    <section id="hero-showcase" className="relative -mx-4 sm:-mx-6 lg:-mx-8 mb-6 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={HERO_POSTER}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-80 blur-2xl"
      />
      <div className="relative mx-auto w-full max-w-3xl lg:max-w-4xl pt-2 pb-5" style={{ WebkitMaskImage: fade, maskImage: fade }}>
        <HeroMotion />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-hanok-cream to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-hanok-cream to-transparent" aria-hidden="true" />
    </section>
  );
}

/* ------------------------------------------------------------------ 동물 친구 운세 카드 */

export function MachinesSection({ onSpin, lastKey = null, access, startKey = null }: SpinProps & { lastKey?: string | null; access?: PickerAccess; startKey?: string | null }) {
  return (
    <section id="machines" className="mb-8 relative z-10 scroll-mt-20">
      <div className="mb-3 px-1">
        <h3 className="font-cute text-[24px] font-normal leading-tight text-hanok-ink">어떤 운이 궁금해?</h3>
        <p className="mt-1 text-[13.5px] text-hanok-muted">운세마다 맡은 도리 친구가 있어. 좌우로 밀어서 돌려 보고, 가운데 친구를 눌러 봐.</p>
      </div>
      <FriendPicker onSpin={onSpin} lastKey={lastKey} access={access} startKey={startKey} />
    </section>
  );
}

/* ------------------------------------------------------------------ 프리미엄 심층 사주서 */

export function PremiumSection({ onSpin }: SpinProps) {
  return (
    <section id="premium" className="mb-8 relative z-10 scroll-mt-20">
      <div className="flex items-end justify-between gap-2 px-1 mb-2">
        <div>
          <h3 className="font-cute text-[22px] font-normal leading-tight text-hanok-ink">신통방통 프리미엄 종합 사주</h3>
          <p className="mt-0.5 text-[13px] text-hanok-muted">나만을 위한 한 권, 먹빛 서재에서 열어 봐.</p>
        </div>
        <span className="shrink-0 hanok-chip">심층 리포트</span>
      </div>
      <div
        className="rounded-[2rem] p-2.5 sm:p-4 bg-[#fffdf6] border border-[#f0dcae] shadow-[0_2px_8px_rgba(120,80,20,0.08)] relative overflow-hidden"
      >
        <div className="relative z-10 pt-1 pb-1">
          {PREMIUM_CARDS.map((p) => (
            <div key={p.key} className="relative mx-auto w-full max-w-[460px] lg:max-w-[560px] transition-transform hover:-translate-y-1 active:scale-[0.98]">
            {p.ribbon && <Sticker text={p.ribbon} testId={"premium-sticker"} />}
            <div
              id={p.key}
              data-testid={"premium-card"}
              role="button"
              tabIndex={0}
              aria-label={`${p.title} 보기`}
              onClick={() => onSpin(p.key, p.fortune, PREMIUM_PRICE_LABEL, true)}
              onKeyDown={(e) => activateOnKey(e, () => onSpin(p.key, p.fortune, PREMIUM_PRICE_LABEL, true))}
              className={`scroll-mt-24 card-water-glow relative flex flex-col justify-between rounded-3xl p-3.5 h-full bg-white cursor-pointer select-none hover:shadow-lg transition-shadow group focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber ${p.card}`}
            >
              <div>
                <div className={`w-full aspect-[16/9] rounded-2xl flex items-center justify-center overflow-hidden mb-3.5 border ${p.imageBox}`}>
                  {/* 도리와 다섯 친구가 살아 움직이는 5초 영상(무음 반복). 재생 전·실패 시에는 첫 장면 그림이 보여요. */}
                  <video
                    data-testid="premium-card-video"
                    role="img"
                    aria-label={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    poster="/videos/premium-main-poster.webp"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  >
                    <source src="/videos/premium-main.mp4" type="video/mp4" />
                    <source src="/videos/premium-main.webm" type="video/webm" />
                  </video>
                </div>

                <p className="text-center text-[10.5px] font-bold tracking-[0.32em] text-[#a07d2c]">THE PREMIUM EDITION</p>
                <h4 className="mt-1.5 text-center font-serifKr text-[20px] font-bold text-hanok-ink">나만을 위한 한 권의 사주서</h4>
                <div aria-hidden="true" className="mx-auto my-2.5 h-px w-3/5 bg-gradient-to-r from-transparent via-[#d9b765] to-transparent" />
                <p className="whitespace-pre-line text-center text-[13px] leading-relaxed text-hanok-muted">{p.desc}</p>
                <p className="mt-2 text-center">
                  <span className="inline-block rounded-full border border-[#e6c887] px-2.5 py-0.5 text-[11.5px] text-[#a07d2c]">20챕터 · 약 100쪽 분량</span>
                </p>
              </div>
              <span className="prem-btn relative mt-4 flex flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border border-[#e6c887]/70 px-3 py-2.5 font-extrabold text-[#fff3c8]">
                <span className="flex items-center gap-1.5 whitespace-nowrap text-[15px]">
                  <span aria-hidden="true">✦</span>
                  <span>한 권 열어 보기</span>
                </span>
                <span className="flex items-center gap-1.5 whitespace-nowrap text-xs text-[#e6c887]">
                  <img src="/images/coin-500.webp" alt="" className="h-4 w-4 object-contain" />
                  조약돌 19개 ({PREMIUM_PRICE_LABEL})
                </span>
                {TRIAL_PERIOD && <span className="text-[11px] font-bold">{TRIAL_PRICE_NOTE}</span>}
              </span>
              <span data-testid="premium-pack-note" className="mt-1.5 block text-center text-[11px] font-semibold leading-snug text-hanok-muted">{PREMIUM_PACK_SHORT}</span>
            </div>
            </div>
          ))}
        </div>
        <div className="relative z-10 mt-3 text-center">
          <Link href="/premium" data-testid="premium-report-link" className="text-sm font-bold text-hanok-brown hover:text-hanok-ink underline underline-offset-4">
            프리미엄 종합 사주 미리보기 →
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 풀이 예시 */

export function SampleSection() {
  return <ReviewsSection />;
}

/* ------------------------------------------------------------------ 소개 (후기 자리) */

const TRUST_POINTS = [
  { title: "500원", desc: "조약돌 하나면 한 번 봐줄게!", titleClass: "text-hanok-amber" },
  { title: "매일 첫 1회 무료", desc: "로그인하면 오늘 운은 도리가 공짜로 ❄️", titleClass: "text-hanok-brown" },
  { title: "내 보관함", desc: "도리가 잘 챙겨둘게!", titleClass: "text-hanok-text" },
] as const;

export function TrustSection() {
  return (
    <section className="rounded-[2rem] bg-hanok-cream border border-hanok-line/70 px-4 py-3.5 sm:p-6 mb-4 shadow-sm relative z-10">
      <div className="inline-flex items-center gap-1.5 text-hanok-brown font-bold text-xs">
        <Icon name="verified" className="text-[18px]" />
        <span>찾아갈 필요 없는 사주</span>
      </div>
      <h3 className="font-cute text-xl sm:text-3xl font-normal text-hanok-ink leading-snug mt-1.5">
        철학관 찾아가지 않아도,
        <br />
        <span className="text-hanok-brown">조약돌 하나</span>로 제대로 된 사주.
      </h3>
      <p className="text-xs sm:text-sm text-hanok-text leading-relaxed mt-1.5">
        예약도 대기도 없이, 내 사주를 꼼꼼하게 풀어낸 풀이를 조약돌 1개 (500원)로 받아봐. 마음에 드는 결과는 보관함에 남겨두고 언제든 다시 볼 수 있어.
      </p>
      <p data-testid="ai-notice" className="text-[11px] sm:text-xs text-hanok-muted leading-relaxed mt-1.5">
        사주 계산은 프로그램이 하고, 풀이 글은 AI 도리가 써. 재미로 보는 참고용이니, 중요한 결정은 꼭 직접 판단해 줘.
      </p>
      <div className="grid grid-cols-3 mt-3 pt-3 border-t border-hanok-line/70">
        {TRUST_POINTS.map((t, i) => (
          <div key={t.title} className={`min-w-0 px-1.5 text-center ${i === 0 ? "" : "border-l border-hanok-line/70"}`}>
            <div className={`font-cute text-[13.5px] sm:text-xl font-normal leading-tight ${t.titleClass}`}>{t.title}</div>
            <div className="text-[11px] sm:text-xs text-hanok-text mt-1 leading-snug">{t.desc}</div>
          </div>
        ))}
      </div>
      {/* 실제 이용 후기가 쌓이면 이 자리에 보여줘. (지어낸 후기나 만족도·적중률 수치는 넣지 않아) */}
    </section>
  );
}

/* ------------------------------------------------------------------ 자주 묻는 질문 */

export function FaqSection() {
  return (
    <section id="faq" data-testid="faq-section" className="rounded-[2.5rem] bg-hanok-cream border border-hanok-line/70 p-4 sm:p-6 mb-4 shadow-sm relative z-10 scroll-mt-20">
      <h3 className="font-cute text-xl sm:text-2xl font-normal text-hanok-ink mb-2 px-1">자주 묻는 질문</h3>
      <div className="divide-y divide-hanok-line/70">
        {FAQ_ITEMS.map((f) => (
          <details key={f.q} className="group py-1">
            <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-1 py-3 text-sm font-bold text-hanok-ink">
              <span>{f.q}</span>
              <span aria-hidden="true" className="text-hanok-muted transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <p className="px-1 pb-3 text-xs sm:text-sm text-hanok-text leading-relaxed">{f.a}</p>
            {f.table && (
              <table data-testid="faq-price-table" className="mb-3 w-full border border-hanok-line/70 text-xs sm:text-sm text-hanok-text">
                <tbody>
                  {f.table.map(([item, price]) => (
                    <tr key={item} className="border-t border-hanok-line/70">
                      <th scope="row" className="bg-hanok-sand px-2.5 py-2 text-left font-bold">{item}</th>
                      <td className="px-2.5 py-2 text-right whitespace-nowrap">{price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 푸터 */

export function Footer() {
  return (
    <footer className="relative z-10 bg-hanok-cream border-t border-hanok-line pt-5 pb-24 sm:pb-8 text-center text-xs text-hanok-muted">
      <div className="max-w-[34rem] lg:max-w-5xl mx-auto px-4 flex flex-col items-center gap-2">
        <div className="flex items-center gap-1.5 text-hanok-brown font-cute font-normal">
          <DoriIcon className="!mr-0" /> {SERVICE_NAME} <span aria-hidden="true">❄️</span>
        </div>
        <p className="text-hanok-muted">“궁금하면 500원! 퐁당, 오늘의 운을 뽑아봐.”</p>
        <ShareSiteBar />
        <div className="flex items-center gap-3 text-hanok-muted mt-2">
          <Link href="/terms" className="hover:text-hanok-brown">
            이용약관
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/privacy" className="hover:text-hanok-brown">
            개인정보처리방침
          </Link>
          <span aria-hidden="true">•</span>
          <Link href="/refund" className="hover:text-hanok-brown">
            환불 안내
          </Link>
        </div>
        <BusinessInfo className="mt-2 max-w-[30rem] lg:max-w-3xl" />
        <div className="text-[11px] text-hanok-muted mt-1">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> {SERVICE_NAME}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
