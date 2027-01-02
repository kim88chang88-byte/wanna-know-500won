"use client";

import { useEffect, useRef } from "react";

/** 화면 전체에 하늘에서 눈꽃송이가 천천히 내리는 배경이에요. (움직임 줄이기 설정이면 CSS 가 숨겨요) */
// delay 가 음수라서, 화면을 열자마자 눈이 이미 여기저기 내리는 중이에요.
// 48송이를 송이마다 크기·속도·흔들림·회전·진하기를 다르게 해서 진짜 눈처럼 흩날려요.
// (Math.random 을 쓰면 서버/브라우저 화면이 어긋나서, 같은 값이 나오는 간단한 난수를 써요)
const COUNT = 48;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r = rng(20261102);
const FLAKES = Array.from({ length: COUNT }, () => {
  const big = r() < 0.2; // 가끔 큰 송이 (가까이 있는 눈 느낌)
  const size = big ? 20 + r() * 6 : 9 + r() * 11;
  const duration = (big ? 12 : 16) + r() * 16; // 큰 송이는 좀 더 빨리, 작은 송이는 더 느긋하게
  return {
    size: Math.round(size * 10) / 10,
    left: `${(r() * 100).toFixed(1)}%`,
    duration: Math.round(duration * 10) / 10,
    delay: -Math.round(r() * duration * 10) / 10,
    sway: Math.round(10 + r() * 38) * (r() < 0.5 ? -1 : 1), // 좌우 흔들림
    spin: Math.round((80 + r() * 300) * (r() < 0.5 ? -1 : 1)), // 도는 방향과 양
    op: Math.round((big ? 0.7 : 0.4 + r() * 0.3) * 100) / 100, // 작은 송이일수록 살짝 흐릿
  };
});

// 눈송이 사이사이에 크리스마스 장식(트리·지팡이사탕·루돌프 등)이 같이 흩날려요.
// 눈보다 적게, 작게, 흐리게 (색도 살짝 빼서) 배경에서 튀지 않고 은은하게 보이게 해요.
const ORNAMENT_IMAGES = ["tree", "candy", "rudolph", "santa", "bell", "snowman", "sock", "gift", "wreath", "ginger"];
const ORNAMENT_COUNT = 14;
const ro = rng(20261225);
const ORNAMENTS = Array.from({ length: ORNAMENT_COUNT }, (_, i) => {
  const size = 28 + ro() * 16;
  const duration = 22 + ro() * 16; // 눈보다 더 느긋하게
  return {
    src: `/images/snow/${ORNAMENT_IMAGES[i % ORNAMENT_IMAGES.length]}.webp`,
    size: Math.round(size * 10) / 10,
    left: `${(((i + ro() * 0.8) / ORNAMENT_COUNT) * 100).toFixed(1)}%`, // 가로로 고르게 퍼뜨려요
    duration: Math.round(duration * 10) / 10,
    delay: -Math.round(ro() * duration * 10) / 10,
    sway: Math.round(18 + ro() * 34) * (ro() < 0.5 ? -1 : 1),
    spin: Math.round((20 + ro() * 50) * (ro() < 0.5 ? -1 : 1)), // 눈보다 덜 빙글빙글
    op: Math.round((0.5 + ro() * 0.22) * 100) / 100,
  };
});

/** 시즌이 끝나면 Vercel 환경변수 NEXT_PUBLIC_SNOW_OFF=1 로 끌 수 있어요. (코드를 지우려면 Landing.tsx 의 <SnowBackground /> 한 줄과 이 파일을 지우면 돼요) */
export default function SnowBackground() {
  if (process.env.NEXT_PUBLIC_SNOW_OFF === "1") return null;
  return <SnowLayer />;
}

function SnowLayer() {
  const box = useRef<HTMLDivElement>(null);
  // 스크롤하는 동안에는 눈을 잠깐 멈춰서 스크롤이 매끄럽게 해요 (멈추면 다시 내려요)
  useEffect(() => {
    let timer = 0;
    const onScroll = () => {
      box.current?.setAttribute("data-scrolling", "true");
      window.clearTimeout(timer);
      timer = window.setTimeout(() => box.current?.removeAttribute("data-scrolling"), 160);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);
  return (
    <div ref={box} aria-hidden="true" data-testid="snow-background" className="snow-box fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {FLAKES.map((f, i) => (
        <div
          key={i}
          className="snow-item"
          style={
            {
              left: f.left,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              "--sway": `${f.sway}px`,
              "--spin": `${f.spin}deg`,
              "--op": f.op,
            } as React.CSSProperties
          }
        />
      ))}
      {ORNAMENTS.map((o, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`o${i}`}
          src={o.src}
          alt=""
          draggable={false}
          className="snow-item snow-ornament"
          style={
            {
              left: o.left,
              width: o.size,
              height: o.size,
              animationDuration: `${o.duration}s`,
              animationDelay: `${o.delay}s`,
              "--sway": `${o.sway}px`,
              "--spin": `${o.spin}deg`,
              "--op": o.op,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
