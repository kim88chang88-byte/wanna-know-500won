"use client";

import Link from "next/link";
import { useEffect } from "react";

/** 화면을 그리다 문제가 생겼을 때 보여 주는 도리 화면 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // 원인을 찾을 수 있게 브라우저 콘솔에도 남겨 둬요.
  useEffect(() => {
    console.error("[화면 오류]", error);
  }, [error]);
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-3 bg-hanok-cream px-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/dori/surprise.webp" alt="깜짝 놀란 수달 도사 도리" className="h-56 w-auto object-contain drop-shadow-[0_10px_10px_rgba(58,36,18,0.18)]" />
      <h1 className="font-cute text-2xl text-hanok-ink">잠깐 문제가 생겼어</h1>
      <p className="text-sm text-hanok-text">잠시 뒤에 다시 시도해 줘.</p>
      {/* 사용자가 캡처해서 알려 주면 원인을 바로 찾을 수 있게, 접어 둔 "문제 내용"을 둬요. (개인정보는 들어 있지 않아요) */}
      <details className="mt-1 max-w-sm text-[11px] text-hanok-muted">
        <summary className="cursor-pointer select-none">문제 내용 보기</summary>
        <p className="mt-1 break-all text-left" data-testid="error-detail">
          {error.name}: {error.message?.slice(0, 300)}
          {error.digest ? ` (digest ${error.digest})` : ""}
        </p>
      </details>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={reset} className="hanok-btn px-6 py-2.5 text-[17px]">다시 시도</button>
        <Link href="/" className="rounded-2xl border border-hanok-line bg-hanok-sand px-6 py-2.5 text-sm font-bold text-hanok-brown">처음으로</Link>
      </div>
    </main>
  );
}
