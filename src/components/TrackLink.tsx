"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { track } from "@/lib/track";
import type { TrackEvent } from "@/lib/visitTrack";

/** 누르면 행동 이름 하나를 남기는 링크 (서버 컴포넌트에서도 쓸 수 있게 따로 뒀어요) */
export default function TrackLink({ event, ...props }: ComponentProps<typeof Link> & { event: TrackEvent }) {
  return <Link {...props} onClick={() => track(event)} />;
}
