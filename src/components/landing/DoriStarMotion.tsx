"use client";

import { useEffect, useRef, useState } from "react";
import { usePauseOffscreen } from "./usePauseOffscreen";

const POSTER = "/images/dori-star-poster.webp";

/** 오늘의 도리 한마디 위쪽 그림: 도리가 별을 돌리며 웃는 짧은 영상(소리 없음, 반복). 움직임 줄이기·데이터 절약 설정에서는 첫 장면 그림만 보여요. */
export default function DoriStarMotion() {
  const [play, setPlay] = useState(false);
  const vid = useRef<HTMLVideoElement>(null);
  usePauseOffscreen(vid, play);
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setPlay(!reduce && !saveData);
  }, []);
  if (!play) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={POSTER} alt="" width={480} height={300} className="h-full w-full object-cover" />;
  }
  return (
    <video ref={vid} autoPlay muted loop playsInline preload="auto" poster={POSTER} aria-hidden="true" data-testid="dori-star-motion" width={480} height={300} className="h-full w-full object-cover">
      <source src="/images/dori-star.webm" type="video/webm" />
      <source src="/images/dori-star.mp4" type="video/mp4" />
    </video>
  );
}
