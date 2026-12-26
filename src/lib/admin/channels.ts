/** 유입 경로 이름(src)을 SNS 채널로 묶어요. src 는 friend / utm:이름 / web:도메인 / direct 중 하나예요. */
export type ChannelId = "instagram" | "youtube" | "threads" | "tiktok" | "kakao" | "naver" | "x" | "facebook" | "friend" | "direct" | "other";

export interface ChannelDef { id: ChannelId; label: string; icon: string; sns: boolean }

export const CHANNELS: ChannelDef[] = [
  { id: "instagram", label: "인스타그램", icon: "📸", sns: true },
  { id: "youtube", label: "유튜브", icon: "▶️", sns: true },
  { id: "threads", label: "스레드", icon: "🧵", sns: true },
  { id: "tiktok", label: "틱톡", icon: "🎵", sns: true },
  { id: "kakao", label: "카카오", icon: "💬", sns: true },
  { id: "naver", label: "네이버", icon: "🟢", sns: true },
  { id: "x", label: "X(트위터)", icon: "✖️", sns: true },
  { id: "facebook", label: "페이스북", icon: "📘", sns: true },
  { id: "friend", label: "친구 초대", icon: "🤝", sns: false },
  { id: "direct", label: "직접 접속", icon: "🔗", sns: false },
  { id: "other", label: "기타 사이트", icon: "🌐", sns: false },
];

/** [채널, 이름표에 들어가면 그 채널로 보는 글자들, 도메인 조각들] */
const RULES: Array<[ChannelId, string[], string[]]> = [
  ["threads", ["thread"], ["threads.net", "threads.com"]],
  ["instagram", ["insta", "ig_", "ig-", "reels"], ["instagram.com"]],
  ["youtube", ["yt", "youtube", "shorts"], ["youtube.com", "youtu.be"]],
  ["tiktok", ["tiktok", "ttok"], ["tiktok.com"]],
  ["kakao", ["kakao", "kko", "kakaotalk"], ["kakao.com", "kakao.co.kr", "daum.net"]],
  ["naver", ["naver", "blog", "cafe"], ["naver.com", "naver.me"]],
  ["x", ["twitter", "x_", "tw_"], ["twitter.com", "x.com", "t.co"]],
  ["facebook", ["facebook", "fb"], ["facebook.com", "fb.com", "fb.me"]],
];

export function channelOf(src: string): ChannelId {
  if (src === "friend") return "friend";
  if (src === "direct" || src === "") return "direct";
  const utm = src.startsWith("utm:");
  const v = src.replace(/^(utm|web):/, "").toLowerCase();
  for (const [id, tags, hosts] of RULES) {
    if (utm ? tags.some((t) => v.includes(t) || v === t.replace(/_$/, "")) : hosts.some((h) => v === h || v.endsWith(`.${h}`))) return id;
  }
  return "other";
}
