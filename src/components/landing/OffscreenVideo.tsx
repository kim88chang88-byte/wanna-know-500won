"use client";

import { useRef, type VideoHTMLAttributes } from "react";
import { usePauseOffscreen } from "./usePauseOffscreen";

/** 화면 밖으로 나가면 멈추고 다시 보이면 이어서 재생하는 <video> 예요. (스크롤이 가벼워져요) */
export default function OffscreenVideo(props: VideoHTMLAttributes<HTMLVideoElement>) {
  const ref = useRef<HTMLVideoElement>(null);
  usePauseOffscreen(ref);
  // eslint-disable-next-line jsx-a11y/media-has-caption
  return <video ref={ref} {...props} />;
}
