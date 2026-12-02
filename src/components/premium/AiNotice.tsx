"use client";

/** AI 풀이를 받지 못했을 때 보여 주는 안내. 기본 풀이는 그대로 보이고, 이 문구만 위에 얹어요. */
export default function AiNotice({ dark = false, gated = false }: { dark?: boolean; gated?: boolean }) {
  return (
    <p
      role="status"
      data-testid="ai-notice"
      className={`mb-4 rounded-2xl border px-4 py-3 text-center text-[13px] leading-relaxed ${
        dark ? "border-[#e6c887]/40 bg-[#e6c887]/10 text-[#f3e7c9]" : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {gated ? "AI 상세 풀이는 이용권이 있을 때 볼 수 있어. 지금은 기본 풀이를 보여 줘." : "풀이를 준비 중이야. 잠시 뒤에 다시 시도해 줘."}
    </p>
  );
}

/** 일반 풀이가 비정상으로 나왔을 때(AI 풀이 실패·한도 초과 등) 위에 붙이는 표시. 다시 받기는 무료예요. */
export function AbnormalBanner({ dark = false, onRetry }: { dark?: boolean; onRetry?: () => void }) {
  return (
    <div
      role="status"
      data-testid="abnormal-banner"
      className={`mb-4 grid gap-1 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed ${
        dark ? "border-[#e8590c]/50 bg-[#e8590c]/15 text-[#ffd9b8]" : "border-orange-300 bg-orange-50 text-orange-900"
      }`}
    >
      <b className="flex items-center gap-1.5 text-[13.5px]">⚠ 비정상 풀이</b>
      <span>자세한 풀이를 받지 못해 기본 글만 보여 주고 있어. 다시 받아 보면 정상으로 나올 수 있어. 다시 받아도 돈이나 횟수는 쓰이지 않아.</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`mt-1 justify-self-start rounded-full border px-3.5 py-1 text-[12.5px] font-bold active:scale-95 ${dark ? "border-[#ffd9b8]/70 text-[#ffd9b8]" : "border-orange-400 text-orange-800"}`}>
          다시 받기
        </button>
      )}
    </div>
  );
}
