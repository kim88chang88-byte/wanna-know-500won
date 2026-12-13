"use client";

import { useState } from "react";
import { isRewardableText, REWARD_MIN_CHARS, REWARD_MONTH_CAP, type RewardResult } from "@/lib/reviewReward";
import { LOW_RATING, MAX_REVIEW_REASONS, MAX_REVIEW_TEXT, REVIEW_REASONS, type ReviewReasonId } from "@/lib/reviews";

type Phase = "idle" | "sending" | "done";

const LABELS = ["", "별로야", "조금 아쉬워", "괜찮아", "좋았어", "아주 좋았어"];

/** 결과 화면 맨 아래의 사용후기 상자. 별점만 눌러도 제출돼요. (결과 하나당 한 번만 낼 수 있어요) */
export default function ReviewBox({ topic, premium, loggedIn = false }: { topic: string; premium: boolean; loggedIn?: boolean }) {
  const [rating, setRating] = useState(0);
  const [reasons, setReasons] = useState<ReviewReasonId[]>([]);
  const [text, setText] = useState("");
  const [publicOk, setPublicOk] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [reward, setReward] = useState<RewardResult>("none");

  function toggleReason(id: ReviewReasonId) {
    setReasons((cur) => (cur.includes(id) ? cur.filter((r) => r !== id) : cur.length >= MAX_REVIEW_REASONS ? cur : [...cur, id]));
  }

  async function submit() {
    if (rating < 1 || phase !== "idle") return;
    setPhase("sending");
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, text, reasons: rating <= LOW_RATING ? reasons : [], topic, premium, publicOk: publicOk && text.trim().length > 0 }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "후기를 저장하지 못했어. 잠시 뒤에 다시 시도해 줘.");
      }
      const data = (await res.json().catch(() => null)) as { reward?: RewardResult } | null;
      const got = data?.reward ?? "none";
      setReward(got);
      // 코인이 늘었으니 위쪽 "내 주머니"가 새로 읽도록 알려요.
      if (got === "granted") window.dispatchEvent(new Event("wanna500:coins"));
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "후기를 저장하지 못했어.");
      setPhase("idle");
    }
  }

  if (phase === "done") {
    return (
      <div data-testid="review-done" role="status" className="mt-5 rounded-2xl bg-hanok-ok-bg border border-hanok-ok-line px-4 py-4 text-center">
        <p className="font-bold text-hanok-ok text-sm">{reward === "granted" ? "후기 고마워! 🎁" : "후기 고마워 ❄️"}</p>
        <p data-testid="review-reward-msg" className="mt-1 text-[11px] text-hanok-ok">
          {reward === "granted"
            ? "정성 후기 선물로 500원 뽑기 1회를 드렸어. 위쪽 주머니에서 확인해 봐."
            : reward === "cap"
              ? "이번 달 후기 선물은 모두 받으셨어. 후기는 소중하게 읽어볼게."
              : reward === "dup"
                ? "같은 후기로는 선물을 한 번만 줘. 후기는 소중하게 읽어볼게."
                : "도리가 더 잘 풀어줄 수 있게 소중하게 읽어볼게."}
        </p>
      </div>
    );
  }

  return (
    <section data-testid="review-box" aria-labelledby="review-h" className="mt-5 rounded-2xl bg-hanok-cream border border-hanok-line/70 px-4 py-4 shadow-sm">
      <h4 id="review-h" className="font-cute font-normal text-sm text-hanok-ink text-center">
        오늘 도리의 풀이는 어땠어?
      </h4>
      <div role="radiogroup" aria-label="별점" className="mt-2 flex justify-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n}점 ${LABELS[n]}`}
            data-testid={`star-${n}`}
            tabIndex={rating === n || (rating === 0 && n === 1) ? 0 : -1}
            onClick={() => setRating(n)}
            onKeyDown={(e) => {
              // 라디오 그룹처럼 화살표 키로 별점을 바꿀 수 있어요.
              const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? Math.min(5, (rating || n) + 1) : e.key === "ArrowLeft" || e.key === "ArrowDown" ? Math.max(1, (rating || n) - 1) : 0;
              if (!next) return;
              e.preventDefault();
              setRating(next);
              (e.currentTarget.parentElement?.querySelector(`[data-testid="star-${next}"]`) as HTMLElement | null)?.focus();
            }}
            className={`text-3xl leading-none px-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-hanok-amber rounded ${n <= rating ? "text-amber-400" : "text-hanok-line"}`}
          >
            <span aria-hidden="true">★</span>
          </button>
        ))}
      </div>
      <p data-testid="star-label" className="mt-1 h-4 text-center text-[11px] font-bold text-hanok-brown">
        {rating > 0 ? LABELS[rating] : "별을 눌러 알려 줘"}
      </p>

      {rating > 0 && (
        <div className="mt-3 space-y-3">
          {rating <= LOW_RATING && (
            <div data-testid="review-reasons">
              <p className="text-[11px] font-bold text-hanok-text mb-1.5">어떤 점이 아쉬웠나? (선택, 최대 {MAX_REVIEW_REASONS}개)</p>
              <div className="flex flex-wrap gap-1.5">
                {REVIEW_REASONS.map((r) => {
                  const on = reasons.includes(r.id);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={on}
                      data-testid={`reason-${r.id}`}
                      onClick={() => toggleReason(r.id)}
                      className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold ${on ? "bg-hanok-brown text-white border-hanok-brown" : "bg-hanok-cream text-hanok-text border-hanok-line hover:bg-hanok-sand"}`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div>
            <label htmlFor="review-text" className="block text-[11px] font-bold text-hanok-text mb-1">
              한 줄 후기 (선택)
            </label>
            <textarea
              id="review-text"
              name="reviewText"
              rows={2}
              maxLength={MAX_REVIEW_TEXT}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="예) 내 얘기 같아서 놀랐어"
              className="w-full rounded-xl border border-hanok-line bg-hanok-cream px-3 py-2 text-sm text-hanok-ink resize-none focus:outline-none focus:ring-2 focus:ring-hanok-amber"
            />
            <p className="mt-1 text-[10px] text-hanok-muted">
              {text.length}/{MAX_REVIEW_TEXT} · 이름·연락처 같은 개인정보는 적지 말아 줘. 후기는 서비스 개선에 써.
            </p>
          </div>
          <p data-testid="review-reward-hint" className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed ${loggedIn && isRewardableText(text) ? "bg-hanok-ok-bg text-hanok-ok" : "bg-hanok-sand text-hanok-brown"}`}>
            {loggedIn
              ? isRewardableText(text)
                ? "🎁 선물 조건을 채웠어! 후기를 남기면 500원 뽑기 1회를 바로 줘."
                : `🎁 ${REWARD_MIN_CHARS}자 이상 정성껏 남기면 500원 뽑기 1회를 선물로 줘. (한 달 ${REWARD_MONTH_CAP}번까지, 별점은 상관없어)`
              : `🎁 로그인하고 ${REWARD_MIN_CHARS}자 이상 정성껏 남기면 500원 뽑기 1회를 선물로 줘.`}
          </p>
          {text.trim().length > 0 && (
            <label className="flex items-start gap-2 rounded-xl bg-hanok-sand/60 px-3 py-2 text-[11px] leading-relaxed text-hanok-text">
              <input type="checkbox" data-testid="review-public" checked={publicOk} onChange={(e) => setPublicOk(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#f09a2b]" />
              <span>(선택) 이 한 줄 후기를 메인 화면에 닉네임을 가려서(예: 장OO) 보여 줘도 좋아. 가린 닉네임, 별점, 글, 뽑은 운세 종류만 공개돼.</span>
            </label>
          )}
          {error && (
            <p role="alert" className="text-[11px] font-bold text-hanok-err">
              {error}
            </p>
          )}
          <button
            type="button"
            data-testid="review-submit"
            disabled={phase === "sending"}
            onClick={submit}
            className="w-full py-2.5 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber text-hanok-ink font-cute font-normal text-sm shadow-md hover:bg-hanok-brown disabled:opacity-60"
          >
            {phase === "sending" ? "보내는 중…" : "후기 남기기"}
          </button>
        </div>
      )}
    </section>
  );
}
