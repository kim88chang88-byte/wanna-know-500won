"use client";

import { useEffect, useState } from "react";

/**
 * 첫 화면의 대문 그림이 화면 밖으로 나가고, 운세 카드 고르는 곳도 아직 안 보일 때만
 * 화면 아래에 따라오는 작은 버튼이에요. (맨 아래 푸터가 보이면 링크를 가리지 않도록 숨겨요) 누르면 운세 카드 고르는 곳으로 올라가요.
 * 휴대폰에서는 하단 메뉴 위로 고개를 내민 도리와 겹치지 않게 그 위에 띄워요.
 * 입력창·로그인 창이 열려 있을 때는 숨겨요.
 * 로그인 전에는 첫 화면의 첫 버튼(오늘의 한마디)으로, 로그인 후에는 운세 카드로 데려가요.
 */
export default function StickyDrawCta({ hidden = false, loggedIn = false }: { hidden?: boolean; loggedIn?: boolean }) {
  const [show, setShow] = useState(false);
  const [guest, setGuest] = useState(false); // 로그인 전 첫 화면인가

  useEffect(() => {
    // 로그인 전에는 대문 그림 대신 도리의 첫인사(daily-try)가 그 자리에 있어요
    const hero = document.getElementById("hero-showcase") ?? document.getElementById("daily-try");
    const machines = document.getElementById("machines");
    const footer = document.querySelector("footer");
    if (!hero || !machines || typeof IntersectionObserver === "undefined") return;
    const seen = { hero: true, machines: false, footer: false };
    const update = () => {
      setGuest(hero.id === "daily-try");
      setShow(!seen.hero && !seen.machines && !seen.footer);
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === hero) seen.hero = e.isIntersecting;
        if (e.target === machines) seen.machines = e.isIntersecting;
        if (e.target === footer) seen.footer = e.isIntersecting;
      }
      update();
    });
    io.observe(hero);
    io.observe(machines);
    if (footer) io.observe(footer); // 맨 아래 이용약관·개인정보처리방침 링크를 가리지 않게, 푸터가 보이면 숨겨요
    return () => io.disconnect();
  }, [loggedIn]);

  if (hidden || !show) return null;
  return (
    <a
      href={guest ? "#daily-try" : "#machines"}
      data-testid="sticky-cta"
      className="fixed bottom-[7rem] left-1/2 lg:bottom-4 z-40 inline-flex w-max whitespace-nowrap -translate-x-1/2 items-center gap-2 rounded-full bg-gradient-to-b from-hanok-amber-light to-hanok-amber px-5 py-2.5 text-[13px] font-bold text-hanok-ink shadow-xl shadow-hanok-amber/40 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-hanok-amber/50"
    >
      {!guest && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/images/coin-500.webp" alt="" width={24} height={24} className="h-6 w-6 shrink-0 object-contain drop-shadow" aria-hidden="true" />
      )}
      {guest ? "오늘의 한마디 무료로 받기" : "오늘의 운 뽑으러 가기"}
    </a>
  );
}
