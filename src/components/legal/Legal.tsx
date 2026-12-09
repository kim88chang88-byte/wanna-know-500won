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

/** 약관/방침 페이지 공통 틀 */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10 text-sm leading-relaxed text-hanok-text">
      <Link href="/" className="text-xs text-hanok-brown hover:underline">
        ← 처음으로
      </Link>
      <h1 className="font-serifKr font-black text-2xl text-hanok-ink mt-3">{title}</h1>
      <p className="text-xs text-hanok-muted mt-1">시행일: {LEGAL_EFFECTIVE_DATE}</p>
      {children}
      <BusinessInfo className="mt-10 border-t border-hanok-line pt-4" />
    </main>
  );
}
