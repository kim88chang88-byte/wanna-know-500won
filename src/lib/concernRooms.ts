/*
 * 상담실 첫 화면에서 고르는 고민 네 가지. 풀이를 보지 않아도 저장된 내 사주로 바로 상담해요.
 * 고민마다 방이 하나씩 이어지고, 무료 질문은 오늘의 한마디와 함께 하루 3번을 나눠 써요.
 */
export const CONCERN_KEYS = ["love", "work", "money", "people"] as const;
export type ConcernRoomKey = (typeof CONCERN_KEYS)[number];

export interface ConcernRoom {
  key: ConcernRoomKey;
  label: string;
  /** 맡아 주는 상담가 (chatRooms.roomCharacter 와 같아요) */
  who: string;
  img: string;
  questions: string[];
}

export const CONCERN_ROOMS: ConcernRoom[] = [
  { key: "love", label: "연애", who: "몽실이", img: "/images/friend-panda.webp", questions: ["요즘 내 연애운은 어떻게 흘러갈까?", "새로운 인연은 언제쯤 만날 수 있을까?", "연애할 때 내가 조심할 점은 뭐야?"] },
  { key: "work", label: "일·진로", who: "룡이", img: "/images/friend-dragon.webp", questions: ["내 성향에 잘 맞는 일은 뭘까?", "회사를 옮기기 좋은 때는 언제일까?", "지금 하는 일에서 인정받으려면 뭘 해야 해?"] },
  { key: "money", label: "돈", who: "보름이", img: "/images/friend-rabbit.webp", questions: ["새는 돈부터 막으려면 뭘 해야 해?", "돈이 들어오기 좋은 때는 언제야?", "나는 돈을 모으는 사주일까?"] },
  { key: "people", label: "사람 관계", who: "도리", img: "/images/friend-dori.webp", questions: ["사람들 사이에서 쉽게 지치는 이유가 뭘까?", "나는 어떤 사람과 잘 맞아?", "새로운 사람과 가까워지기 좋은 때는 언제일까?"] },
];

export function isConcernKey(v: unknown): v is ConcernRoomKey {
  return typeof v === "string" && (CONCERN_KEYS as readonly string[]).includes(v);
}

export const concernRoom = (key: ConcernRoomKey): ConcernRoom => CONCERN_ROOMS.find((c) => c.key === key)!;

/** 방 이름과 AI 가 보는 주제 줄 */
export const concernSummary = (key: ConcernRoomKey): string => `주제: ${concernRoom(key).label} 고민`;
