"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TERM_GLOSS } from "@/lib/termGloss";

/** 사주 용어에 올리면(폰은 누르면) 한두 줄 뜻이 뜨는 말풍선 */
export default function TermTip({ term }: { term: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const gloss = TERM_GLOSS[term];

  const place = useCallback(() => {
    const el = ref.current;
    const tip = tipRef.current;
    if (!el || !tip) return;
    const r = el.getBoundingClientRect();
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    const above = r.top - h - 8;
    setPos({ left, top: above < 8 ? r.bottom + 8 : above });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
    else setPos(null);
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.target instanceof Node && ref.current?.contains(e.target)) return;
      setOpen(false);
    };
    const hide = () => setOpen(false);
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [open]);

  if (!gloss) return <>{term}</>;
  return (
    <>
      <span
        ref={ref}
        role="button"
        tabIndex={0}
        data-testid="term-tip"
        aria-expanded={open}
        aria-label={`${term} 뜻 보기`}
        onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="cursor-help border-b-[1.5px] border-dotted border-brand-500/60"
      >
        {term}
      </span>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            data-testid="term-tip-bubble"
            style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? "visible" : "hidden" }}
            className="pointer-events-none fixed z-[80] max-w-[260px] rounded-xl bg-[#2a2140] px-3 py-2 text-[12.5px] leading-[1.55] text-white shadow-[0_6px_20px_rgba(0,0,0,0.25)]"
          >
            <b className="mb-0.5 block text-[12px] opacity-85">{term}</b>
            {gloss}
          </div>,
          document.body,
        )}
    </>
  );
}
