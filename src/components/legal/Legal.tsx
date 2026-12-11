import Link from "next/link";
import type { ReactNode } from "react";
import { CONTACT_EMAILS, LEGAL_EFFECTIVE_DATE } from "@/lib/siteInfo";
import BusinessInfo from "./BusinessInfo";

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-serifKr font-bold text-lg text-hanok-ink mt-8 mb-2">{children}</h2>;
}

export function ContactList() {
  return (
    <ul className="list-disc pl-5 space-y-1">
      {CONTACT_EMAILS.map((m) => (
        <li key={m}>
          <a href={`mailto:${m}`} className="text-hanok-brown underline">
            {m}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** 약관/방침 페이지 공통 틀 (맨 위 "처음으로"는 스크롤해도 계속 보여요) */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <div data-testid="legal-sticky-back" className="sticky top-0 z-30 border-b border-hanok-line/70 bg-hanok-cream/95 backdrop-blur">
        <div className="mx-auto max-w-2xl px-4 py-2.5">
          <Link href="/" className="inline-flex items-center gap-1 rounded-full border border-hanok-line bg-[#fffdf6] px-3 py-1 text-xs font-bold text-hanok-brown active:translate-y-0.5">
            ← 처음으로
          </Link>
        </div>
      </div>
      <main className="max-w-2xl mx-auto px-4 pb-10 pt-6 text-sm leading-relaxed text-hanok-text">
        <h1 className="font-serifKr font-black text-2xl text-hanok-ink">{title}</h1>
        <p className="text-xs text-hanok-muted mt-1">시행일: {LEGAL_EFFECTIVE_DATE}</p>
        {children}
        <BusinessInfo className="mt-10 border-t border-hanok-line pt-4" />
      </main>
    </>
  );
}
