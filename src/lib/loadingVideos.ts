/*
 * 풀이를 기다리는 동안 보여 주는 로딩 영상. 운세마다 맡은 친구의 영상이 있으면 그걸 쓰고, 없으면 기본(신년운 도리) 영상을 써요.
 * 새 영상을 더하려면 public/videos 에 `<이름>-loading.mp4/.webm/-poster.webp` 를 넣고 아래 표에 운세 이름을 적어 주세요.
 */
export type LoadingVideo = "newyear" | "success" | "health" | "love" | "compat" | "wealth";

const BY_FORTUNE: Record<string, LoadingVideo> = {
  성공운: "success",
  건강운: "health",
  재물운: "wealth",
  "연애·결혼운": "love",
};

export function loadingVideoFor(fortune: string): LoadingVideo {
  if (fortune.includes("궁합")) return "compat";
  return BY_FORTUNE[fortune] ?? "newyear";
}

export function loadingVideoSrc(v: LoadingVideo): { mp4: string; webm: string; poster: string } {
  const base = `/videos/${v === "newyear" ? "newyear" : v}-loading`;
  return { mp4: `${base}.mp4`, webm: `${base}.webm`, poster: `${base}-poster.webp` };
}
