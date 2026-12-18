"use client";

import { useEffect, useState } from "react";
import { TRIAL_NOTICE, TRIAL_PERIOD } from "@/lib/trialNotice";
import { track } from "@/lib/track";
import { DEMO_COINS, DEMO_MONTH_CAP } from "@/lib/demoBuy";
import { pebbleText } from "@/lib/currency";
import { payKeyBlocked, payLive } from "@/lib/payMode";
import { startTossPayment, tossErrorMessage } from "@/lib/tossClient";
import type { PayResume } from "@/lib/payResume";

/*
 * 도리 메뉴판(구매 화면). 지금은 결제창이 없어서 "체험 구매"으로 이어져요.
 * 체험은 실제로 결제되지 않고, 상품에 맞는 조약돌만 들어와요. (한 계정 한 달 3번)
 * 모든 단계에 "체험 구매 · 실제 결제 없음"을 적어서, 진짜로 결제된 것처럼 보이지 않게 해요.
 * 한도(3번)를 다 쓰면 "오픈 알림 받기"로 이어지고, 알림 신청은 이름·연락처 없이 "눌렀다"는 사실만 익명으로 세요.
 */
export type ProductId = "pack1" | "pack2" | "pack7" | "pack22";

interface Product {
  id: ProductId;
  name: string;
  price: number;
  line: string;
  bonus?: string;
  use: string;
  best?: boolean;
  hot?: boolean;
}

export const PRODUCTS: Product[] = [
  { id: "pack1", name: "조약돌 1개", price: 500, line: "", use: "일반 풀이 1회 (또는 상담실 질문 5번)" },
  { id: "pack2", name: "조약돌 2개", price: 1000, line: "", use: "일반 풀이 2회 · 궁합 1회 (또는 상담실 질문 10번)" },
  { id: "pack7", name: "진주 1개", price: 3000, line: "", bonus: "+ 보너스 조약돌 1개", use: "조약돌 7개 분량 · 일반 풀이 7회 또는 궁합 3회 + 풀이 1회", hot: true },
  { id: "pack22", name: "진주 3개", price: 9000, line: "", bonus: "+ 보너스 조약돌 4개", use: "조약돌 22개 분량 · 프리미엄 종합 사주 1회(진주 3개 + 조약돌 1개) + 조약돌 3개", best: true },
];

const DemoNote = ({ className = "" }: { className?: string }) => (
  <p data-testid="demo-note" className={`rounded-xl border border-hanok-warn-line bg-hanok-warn-bg px-3 py-2 text-xs font-bold leading-relaxed text-hanok-warn ${className}`}>🧪 {TRIAL_NOTICE}</p>
);

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export default function PurchaseModal({ preselect, onClose, onContinue, continueLabel = "이어서 풀이 보기", resume, resumeTag }: { preselect?: ProductId; /** 토스 결제 뒤 돌아와서 이어 갈 메뉴 (없으면 결제 전 주소로만 돌아가요) */ resume?: PayResume; resumeTag?: string | null; onClose: () => void; /** 이어 가기 버튼 글자 */ continueLabel?: string; /** 풀이를 보려다 충전하러 온 경우: 결제가 끝나면 "이어서 풀이 보기"로 바로 이어 가 */ onContinue?: () => void }) {
  const [step, setStep] = useState<"buy" | "confirm" | "done" | "soon">("buy");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<"" | "login" | "fail">("");
  const [gotCoins, setGotCoins] = useState(0);
  const [balance, setBalance] = useState(0);
  const [sel, setSel] = useState<ProductId | null>(preselect ?? null);
  const [agree, setAgree] = useState(false);
  const [notified, setNotified] = useState(false);
  const picked = PRODUCTS.find((p) => p.id === sel) ?? null;
  /** 심사용 계정으로 로그인했고 토스가 켜져 있으면 true: 이때만 결제 버튼이 토스 결제창으로 이어져요 */
  const [toss, setToss] = useState(payLive());
  const [tossMsg, setTossMsg] = useState("");

  useEffect(() => {
    if (payLive()) return;
    let live = true;
    fetch("/api/pay/toss/eligible", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { eligible?: boolean } | null) => {
        if (live && d?.eligible === true) setToss(true);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  async function payToss() {
    if (!picked || busy) return;
    if (payKeyBlocked()) {
      setTossMsg("결제를 준비 중이에요. 잠시 뒤에 다시 시도해 주세요.");
      return;
    }
    setBusy(true);
    setTossMsg("");
    try {
      await startTossPayment(picked.id, resume ? { target: resume, tag: resumeTag } : undefined);
    } catch (e) {
      console.error("[toss]", e);
      setTossMsg(tossErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function buyDemo() {
    if (!picked || busy) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/pay/demo-buy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product: picked.id }) });
      const d = (await res.json().catch(() => null)) as { ok?: boolean; coins?: number; balance?: number; error?: string } | null;
      if (res.ok && d?.ok) {
        track("pay_demo");
        setGotCoins(d.coins ?? DEMO_COINS[picked.id]);
        setBalance(d.balance ?? 0);
        window.dispatchEvent(new Event("wanna500:coins"));
        setStep("done");
      } else if (res.status === 429) {
        setStep("soon");
      } else {
        setErr(res.status === 401 ? "login" : "fail");
      }
    } catch {
      setErr("fail");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/45 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="도리 메뉴판" onClick={(e) => e.stopPropagation()} className="max-h-[92vh] w-full max-w-[380px] overflow-y-auto rounded-t-3xl bg-hanok-cream shadow-xl sm:rounded-3xl">
        {step === "buy" ? (
          <>
            <div className="flex items-center justify-between bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-4 py-3.5 text-hanok-ink">
              <h2 className="text-base font-extrabold">도리 메뉴판</h2>
              <button type="button" onClick={onClose} aria-label="닫기" className="text-lg leading-none">✕</button>
            </div>
            {toss && TRIAL_PERIOD && <p data-testid="demo-note" className="border-b border-hanok-warn-line bg-hanok-warn-bg px-4 py-2 text-center text-xs font-bold leading-relaxed text-hanok-warn">🧪 {TRIAL_NOTICE}</p>}
            {!toss && TRIAL_PERIOD && <p className="border-b border-hanok-warn-line bg-hanok-warn-bg px-4 py-2 text-center text-xs font-bold leading-relaxed text-hanok-warn">🧪 {TRIAL_NOTICE}</p>}
            <p className="bg-hanok-sand px-4 py-2.5 text-center text-xs font-semibold text-hanok-brown">조약돌 1개 = 500원 · 진주 1개 = 3,000원(조약돌 6개) · 뽑기 1회 또는 상담실 질문 5번</p>
            <div role="radiogroup" aria-label="상품 선택">
              {PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={sel === p.id}
                  onClick={() => setSel(p.id)}
                  className={`flex w-full items-center justify-between gap-3 border-t border-hanok-line/60 px-4 py-3.5 text-left ${sel === p.id ? "bg-hanok-sand shadow-[inset_3px_0_0_#a8641a]" : "bg-hanok-cream"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.id === "pack1" ? "/images/coin-500.webp" : p.id === "pack2" ? "/images/pack-pebble2.webp" : p.id === "pack7" ? "/images/pack-pearl1.webp" : "/images/pack-pearl3.webp"} alt="" width={72} height={72} className="h-[4.5rem] w-[4.5rem] shrink-0 object-contain drop-shadow-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-extrabold text-hanok-ink">
                      {p.name}
                      {p.hot && <span className="rounded-md bg-hanok-err px-1.5 py-px text-[10px] font-extrabold text-white">HOT</span>}
                      {p.best && <span className="rounded-md bg-hanok-brown px-1.5 py-px text-[10px] font-extrabold text-white">BEST</span>}
                    </p>
                    {(p.line || p.bonus) && (
                      <p className="mt-0.5 text-[12.5px] font-bold">
                        {p.line && <span className="text-hanok-amber">{p.line}</span>}
                        {p.bonus && <span className="text-hanok-warn">{p.bonus}</span>}
                      </p>
                    )}
                    <p className="text-[11.5px] text-hanok-muted">{p.use}</p>
                  </div>
                  <p className="shrink-0 text-base font-extrabold text-hanok-ink">{won(p.price)}</p>
                </button>
              ))}
            </div>
            <div className="space-y-2 border-t border-hanok-line/60 px-4 pb-4 pt-3">
              <label className="flex items-start gap-2 text-[11.5px] leading-relaxed text-hanok-muted">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <a href="/terms" target="_blank" rel="noreferrer" className="underline">이용약관</a>·<a href="/refund" target="_blank" rel="noreferrer" className="underline">환불 안내</a>에 동의해.{!toss && TRIAL_PERIOD && " 지금은 체험이라 환불할 돈이 없어."}
                </span>
              </label>
              <button
                type="button"
                disabled={!picked || !agree}
                onClick={() => {
                  track("pay_open");
                  setErr("");
                  if (toss) void payToss();
                  else setStep("confirm");
                }}
                className="w-full rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-3 text-sm font-extrabold text-hanok-ink disabled:opacity-50"
              >
                {picked ? (toss || !TRIAL_PERIOD ? (busy ? "결제창 여는 중…" : `${won(picked.price)} 결제하기`) : `${won(picked.price)} 체험 결제하기`) : "상품을 골라 줘"}
              </button>
              {toss && tossMsg && <p role="alert" className="text-xs font-bold text-hanok-err">{tossMsg}</p>}
              <p className="rounded-xl border border-dashed border-hanok-line px-3 py-2 text-xs leading-relaxed text-hanok-muted">
                <b className="text-hanok-text">무료로 받는 방법</b>
                <br />
                정성 후기(월 2개) · 친구 초대 · 도장 3일 연속
              </p>
            </div>
          </>
        ) : step === "confirm" && picked ? (
          <div className="space-y-3 p-5">
            <h2 className="text-base font-extrabold text-hanok-ink">체험 결제 확인</h2>
            <DemoNote />
            <p className="text-sm leading-relaxed text-hanok-text">돈이 나가지 않고, 카드·계좌 정보도 받지 않아. 구매 흐름을 미리 써 보는 체험이야.</p>
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between border-t border-hanok-line/60 pt-2"><dt className="text-hanok-muted">상품</dt><dd className="font-bold">{picked.name}</dd></div>
              <div className="flex justify-between border-t border-hanok-line/60 pt-2"><dt className="text-hanok-muted">받게 되는 것</dt><dd className="font-bold">{pebbleText(DEMO_COINS[picked.id])}</dd></div>
              <div className="flex justify-between border-t border-hanok-line/60 pt-2"><dt className="text-hanok-muted">결제 금액</dt><dd className="font-bold">0원 (체험)</dd></div>
              <div className="flex justify-between border-t border-hanok-line/60 pt-2"><dt className="text-hanok-muted">체험 한도</dt><dd className="font-bold">한 달 {DEMO_MONTH_CAP}번</dd></div>
            </dl>
            {err === "login" && <p role="alert" className="rounded-xl border border-hanok-err-line bg-hanok-err-bg px-3 py-2 text-xs text-hanok-err">로그인한 뒤에 체험할 수 있어. 위쪽 로그인 버튼을 눌러 줘.</p>}
            {err === "fail" && <p role="alert" className="rounded-xl border border-hanok-err-line bg-hanok-err-bg px-3 py-2 text-xs text-hanok-err">지금은 체험을 받지 못했어. 잠시 뒤 다시 눌러 줘.</p>}
            <button type="button" disabled={busy} onClick={buyDemo} className="w-full rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-3 text-sm font-extrabold text-hanok-ink disabled:opacity-50">
              {busy ? "받는 중…" : "체험으로 받기"}
            </button>
            <button type="button" onClick={() => setStep("buy")} className="w-full py-1.5 text-xs text-hanok-muted">돌아가기</button>
          </div>
        ) : step === "done" ? (
          <div className="space-y-3 p-5">
            <h2 className="text-base font-extrabold text-hanok-ink">구매 완료 (체험)</h2>
            <p className="text-center text-xl font-black text-hanok-ink">🎉 {pebbleText(gotCoins)} 분량이 들어왔어</p>
            <p role="status" className="rounded-xl border border-hanok-ok-line bg-hanok-ok-bg px-3 py-2.5 text-center text-sm font-bold text-hanok-ok">체험 구매로 받은 조약돌이야. 실제 결제는 없었어.</p>
            <DemoNote />
            {balance > 0 && <p className="text-center text-[13px] text-hanok-text">내 잔액 <b>{pebbleText(balance)}</b> · 풀이 뽑기나 상담실 질문에 쓸 수 있어</p>}
            <button type="button" data-testid={onContinue ? "pay-continue" : undefined} onClick={onContinue ?? onClose} className="w-full rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-3 text-sm font-extrabold text-hanok-ink">
              {onContinue ? continueLabel : "확인"}
            </button>
          </div>
        ) : (
          <div className="space-y-3 p-5">
            <h2 className="text-base font-extrabold text-hanok-ink">결제는 곧 열려</h2>
            <p className="text-sm leading-relaxed text-hanok-text">이번 달 체험 구매 3번을 모두 썼어. 다음 달 1일에 다시 열려. 정식 결제가 열리면 가장 먼저 알려 줄게. 알림만 받으면 되고, 아무것도 결제되지 않아.</p>
            {notified ? (
              <p role="status" className="rounded-xl border border-hanok-ok-line bg-hanok-ok-bg px-3 py-2.5 text-sm text-hanok-ok">알림 신청 완료! 결제가 열리면 알려 줄게 ❄️</p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  track("pay_notify");
                  setNotified(true);
                }}
                className="w-full rounded-2xl bg-gradient-to-b from-hanok-amber-light to-hanok-amber py-3 text-sm font-extrabold text-hanok-ink"
              >
                오픈 알림 받기
              </button>
            )}
            <button type="button" onClick={onClose} className="w-full py-1.5 text-xs text-hanok-muted">
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
