"use client";

import { useEffect, useRef, useState } from "react";
import { usePauseOffscreen } from "./usePauseOffscreen";

const HERO_POSTER = "/images/hero-motion-poster.webp";

/** 대문: 도리와 친구들이 인사하는 짧은 영상(소리 없음, 반복). 영상이 오기 전과 "움직임 줄이기" 설정에서는 첫 장면 그림만 보여요. */
export default function HeroMotion() {
  const [play, setPlay] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  usePauseOffscreen(vid, play);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setPlay(!reduce && !saveData);
  }, []);
  const alt = "수달 도사 도리와 오행 친구들이 손을 흔들며 인사해";
  if (!play) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={HERO_POSTER} alt={alt} width={640} height={360} className="block h-auto w-full" />;
  }
  return (
    <video
      ref={vid}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={HERO_POSTER}
      aria-label={alt}
      data-testid="hero-motion"
      width={640}
      height={360}
      className="block h-auto w-full"
    >
      <source src="/images/hero-motion.webm" type="video/webm" />
      <source src="/images/hero-motion.mp4" type="video/mp4" />
    </video>
  );
}
