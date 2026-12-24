/** 목록을 불러오는 동안 보여 줄 자리 표시. 글자만 있을 때보다 무엇이 나올지 알 수 있어요. */
export function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" data-testid="list-skeleton" className="space-y-2.5">
      <span className="sr-only">{label}…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden="true" className="h-[72px] rounded-[18px] border border-hanok-line/60 bg-hanok-sand motion-safe:animate-pulse" />
      ))}
    </div>
  );
}

/** 불러오기에 실패했을 때: 이유와 함께 그 자리에서 다시 시도할 수 있게 해요. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" data-testid="load-error" className="rounded-2xl border border-hanok-line bg-hanok-sand p-4 text-center">
      <p className="text-sm text-hanok-brown">{message}</p>
      <button type="button" onClick={onRetry} className="mt-3 rounded-full border border-hanok-amber bg-hanok-cream px-5 py-2 text-sm font-bold text-hanok-ink active:scale-95 transition-transform">
        다시 시도
      </button>
    </div>
  );
}
