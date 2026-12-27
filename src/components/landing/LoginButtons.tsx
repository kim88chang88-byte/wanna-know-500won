"use client";

import { useEffect, useState } from "react";
import EmailLogin from "./EmailLogin";
import { peekAfterLoginConcern, withConcernParam } from "@/lib/afterLoginChat";
import { getBrowserStorage } from "@/lib/drawCounter";
import { currentExternalTarget, detectInApp, kakaoExternalUrl, type InAppKind } from "@/lib/inAppBrowser";

/** 기본 브라우저로 넘길 주소. 고른 상담 질문이 있으면 같이 실어 보내요. */
function externalTarget(): string {
  if (typeof window === "undefined") return currentExternalTarget(null);
  return withConcernParam(currentExternalTarget(window.location), peekAfterLoginConcern(getBrowserStorage()));
}

/** 로그인 버튼 세 개 (카카오 · 구글 · 네이버 순서, 로그인 창과 보관함에서 같이 써요) */
export default function LoginButtons({ className = "flex flex-col gap-2.5" }: { className?: string }) {
  const base = "w-full min-h-[50px] py-3 px-4 rounded-full font-bold text-[15px] flex items-center justify-center gap-2.5 shadow-sm active:scale-[0.98] transition-transform";
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(false);
  // 카톡·인스타 같은 앱 안 브라우저에서는 구글이 로그인을 막아서, 구글 버튼 대신 안내를 보여줘요. (화면이 처음 그려진 뒤에 알아봐요)
  // undefined = 아직 모름(처음 그릴 때): 이때는 구글 버튼 대신 자리만 비워 둬요
  const [inApp, setInApp] = useState<InAppKind | null | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setInApp(detectInApp(navigator.userAgent));
  }, []);
  async function copyLink() {
    const url = externalTarget();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("이 주소를 복사해서 기본 브라우저에 붙여넣어 줘", url);
    }
  }
  // 메일 발송 설정이 끝났을 때만 이메일 로그인 버튼을 보여줘요.
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/email", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { enabled?: boolean } | null) => {
        if (alive && d?.enabled) setEmailEnabled(true);
      })
      .catch(() => {
        /* 못 읽으면 소셜 로그인만 보여요 */
      });
    return () => {
      alive = false;
    };
  }, []);

  if (emailOpen) {
    return (
      <div className={className}>
        <EmailLogin onBack={() => setEmailOpen(false)} />
      </div>
    );
  }
  return (
    <div className={className}>
      {/* 카카오 로그인은 서버 주소로 이동해서 진행해 (카카오 로그인 화면 → 다시 이 서비스로) */}
      <a href="/api/auth/kakao" data-testid="kakao-login" className={`${base} bg-[#FEE500] text-[#191919]`}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#191919" d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.87 5.33 4.68 6.74l-.96 3.5a.4.4 0 0 0 .6.44l4.1-2.72c.5.05 1.04.04 1.58.04 5.52 0 10-3.58 10-8S17.52 3 12 3z" />
        </svg>
        <span>카카오로 로그인</span>
      </a>
      {inApp === undefined ? (
        <div data-testid="google-slot" aria-hidden="true" className="h-[50px]" />
      ) : inApp ? (
        <div data-testid="google-inapp-note" className="rounded-2xl border border-hanok-line bg-hanok-sand/60 px-3 py-2.5 text-center text-[11.5px] leading-relaxed text-hanok-text">
          <p>이 앱 안에서는 구글 로그인이 막혀 있어. 카카오·네이버로 로그인하거나, 구글로 하려면 기본 브라우저로 열어 줘.</p>
          {inApp === "kakaotalk" ? (
            <a href={kakaoExternalUrl(externalTarget())} data-testid="open-external" className="mt-1.5 inline-block font-bold text-hanok-brown underline underline-offset-4">
              기본 브라우저로 열기
            </a>
          ) : (
            <button type="button" data-testid="copy-link-external" onClick={copyLink} className="mt-1.5 font-bold text-hanok-brown underline underline-offset-4">
              {copied ? "복사했어! 기본 브라우저에 붙여넣어 줘" : "주소 복사해서 기본 브라우저로 열기"}
            </button>
          )}
        </div>
      ) : (
      <a href="/api/auth/google" data-testid="google-login" className={`${base} bg-hanok-cream text-[#3c4043] border border-gray-300`}>
        <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
          <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        <span>구글로 로그인</span>
      </a>
      )}
      <a href="/api/auth/naver" data-testid="naver-login" className={`${base} bg-[#03C75A] text-white`}>
        <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-[4px] bg-white text-[13px] font-black leading-none text-[#03C75A]">N</span>
        <span>네이버로 로그인</span>
      </a>
      {inApp === null && (
        <p data-testid="inapp-hint" className="text-center text-[10.5px] leading-relaxed text-hanok-muted">카톡·인스타·스레드 같은 앱 안에서 열었다면 구글 로그인이 막힐 수 있어. 그땐 카카오·네이버로 로그인하거나 기본 브라우저로 열어 줘.</p>
      )}
      {emailEnabled && (
        <>
          <div className="flex items-center gap-2 text-[11px] text-hanok-muted" aria-hidden="true">
            <i className="h-px flex-1 bg-gray-200" />
            <span>또는</span>
            <i className="h-px flex-1 bg-gray-200" />
          </div>
          <button type="button" data-testid="email-login" onClick={() => setEmailOpen(true)} className="mx-auto flex min-h-9 items-center gap-1.5 text-[13px] font-bold text-hanok-brown underline underline-offset-4">
            <span aria-hidden="true">✉️</span>
            <span>이메일로 로그인 ›</span>
          </button>
        </>
      )}
    </div>
  );
}
