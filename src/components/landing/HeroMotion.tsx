"use client";

import { useEffect, useRef, useState } from "react";
import { usePauseOffscreen } from "./usePauseOffscreen";

/**
 * 대문: 한복을 입고 새해 인사를 하는 도리와 친구들(호야·보름이·도리·룡이·몽실이) 영상이에요. (소리 없음, 반복)
 * 영상이 오기 전과 "움직임 줄이기"·데이터 절약 설정에서는 첫 장면 그림(poster)만 보여요.
 * 원본 영상의 둥근 검은 모서리는 잘라 냈어요(920×354).
 * poster 는 같은 영상의 4.0초 장면(다섯 명이 모두 눈을 뜨고 손을 흔드는 순간)을 같은 방식으로 잘라 만든 그림이에요.
 */
export const HERO_POSTER = "/videos/hero-hanbok-newyear-poster.webp";
export const HERO_WEBM = "/videos/hero-hanbok-newyear.webm";
export const HERO_MP4 = "/videos/hero-hanbok-newyear.mp4";
export const HERO_W = 920;
export const HERO_H = 354;
export const HERO_ALT = "한복을 입은 호야, 보름이, 도리, 룡이, 몽실이가 벚꽃과 등불 아래에서 복주머니를 들고 손을 흔들며 새해 인사를 해";

/** 영상 원래 비율(920:354)로 보여 줘서 얼굴이 잘리거나 늘어나지 않고, 크기를 미리 잡아 두어 화면이 흔들리지 않아요. */
export default function HeroMotion() {
  const [play, setPlay] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  usePauseOffscreen(vid, play);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setPlay(!reduce && !saveData);
  }, []);
  useEffect(() => {
    if (vid.current) vid.current.muted = true; // 일부 브라우저는 속성만으로는 소리를 못 끄는 경우가 있어요
  }, [play]);
  const box = "block h-auto w-full aspect-[920/354]";
  if (!play) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={HERO_POSTER} alt={HERO_ALT} width={HERO_W} height={HERO_H} loading="eager" decoding="async" fetchPriority="high" data-testid="hero-poster" className={box} />;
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
      aria-label={HERO_ALT}
      data-testid="hero-motion"
      width={HERO_W}
      height={HERO_H}
      className={box}
    >
      <source src={HERO_WEBM} type="video/webm" />
      <source src={HERO_MP4} type="video/mp4" />
    </video>
  );
}
