import { MOOD_AVAILABLE, cleanMood, type MoodId } from "./moods";

/*
 * 상담가 자세 시스템. 도리 자세 시트 9종:
 * 기본 인사(greet) · 듣는 중(listen) · 생각 중(think) · 놀람(surprise) · 기쁨·응원(laugh/cheer) · 위로(sad)
 * · 설명 중(explain) · 졸림·하품(sleepy) · 배웅 인사(bye)   (+ 정색 stern 은 기존 그대로)
 *
 * 어떤 자세를 쓸지는 여기서 한 번에 정해요(순수 함수). 그림이 아직 없는 자세는 평소 그림으로 돌아가서,
 * 그림이 들어오는 대로 POSE_AVAILABLE 한 줄만 고치면 켜져요.
 * - listen/think 는 대화 단계, 나머지는 답 하나당 자세 하나(한 답 안에서 바뀌지 않아요)
 * - 심각한 고민(위기 안내·위험 표시)이 있으면 차분한 자세(평소·위로·듣는 중·생각 중)만 써요
 */
export type PoseId = MoodId | "listen" | "greet" | "sleepy" | "bye";

/** 상담가별로 그림이 실제로 있는 자세. 새 자세 그림은 public/images/counselors/mood/<상담가>-<자세>.webp 로 넣고 여기에 더해요. */
export const POSE_AVAILABLE: Record<string, PoseId[]> = Object.fromEntries(Object.entries(MOOD_AVAILABLE).map(([k, v]) => [k, [...v] as PoseId[]]));

/** 위기 상황에서도 어울리는 차분한 자세 */
const CALM: PoseId[] = ["sad", "listen", "think"];

export interface PoseInput {
  /** 이용자가 입력창에 글을 쓰는 중 */
  typing: boolean;
  /** 답을 기다리는 중 */
  busy: boolean;
  /** 마지막 답이 도리 답이면 그 답의 표정·안내 여부 */
  answer: { mood?: unknown; quiet?: boolean; error?: boolean } | null;
  /** 최근 답 중에 마음이 힘든 말에 안내한 답이 있었는지 */
  serious: boolean;
  /** 아직 한 마디도 나누지 않은 방 */
  fresh: boolean;
  /** 마지막으로 이용자가 한 말 */
  lastUser: string | null;
  /** 지금 시각(0~23, 이 기기 시간) */
  hour: number;
}

export const isNight = (hour: number) => hour >= 23 || hour < 5;
/** "잘 가", "이만 갈게", "안녕히" 같은 작별 인사 */
export const isFarewell = (t: string | null | undefined) => !!t && /(잘\s?가|이만\s?(갈게|가볼게|자러|잘게)|안녕히|다음에\s?(또\s?)?(봐|보자|올게)|내일\s?(또\s?)?(봐|보자|올게)|바이바이|^\s*(바이|빠이|bye)\s*[!.~]*\s*$|고마워.{0,8}(갈게|잘게))/i.test(t);

export function pickPose(i: PoseInput): PoseId | null {
  const allow = (p: PoseId | null): PoseId | null => (p && i.serious && !CALM.includes(p) ? null : p);
  if (i.busy) return "think";
  if (i.typing) return "listen";
  if (!i.answer) return i.fresh ? allow("greet") : null;
  if (i.answer.quiet || i.answer.error) return null;
  if (isFarewell(i.lastUser)) return allow("bye");
  const mood = cleanMood(i.answer.mood);
  if (mood) return allow(mood);
  return isNight(i.hour) ? allow("sleepy") : null;
}

/** 그림 경로(/images/counselors/<상담가>.webp)와 자세로 보여 줄 그림을 정해요. 그림이 없는 자세는 평소 그림이에요. */
export function poseScene(scene: string, pose: PoseId | null | undefined): string {
  const name = /\/images\/counselors\/([a-z]+)\.webp$/.exec(scene)?.[1];
  if (!name || !pose || !(POSE_AVAILABLE[name] ?? []).includes(pose)) return scene;
  return `/images/counselors/mood/${name}-${pose}.webp`;
}

/** 직접 그림 요청에 쓰는 목록: 아직 없는 자세 그림(아스트로 제작 요청용) */
export const REQUIRED_POSES: PoseId[] = ["greet", "listen", "surprise", "sleepy", "bye"];
export const missingPoses = (name: string): PoseId[] => REQUIRED_POSES.filter((p) => !(POSE_AVAILABLE[name] ?? []).includes(p));

/* ───────── 미세 애니메이션 프레임 ─────────
 * 자세마다 정지 그림 대신(또는 더해서) 프레임 3~4장을 순서대로 반복해 영상처럼 보이게 해요.
 * 파일: public/images/counselors/mood/<상담가>-<자세>-<번호>.webp  (번호는 1부터, 640×640 권장)
 * 재생 순서: 4장이면 1→2→3→4→3→2, 3장이면 1→2→3→2 를 반복(0.2초 간격).
 * 프레임이 아직 없는 자세는 정지 그림 그대로예요. 그림이 들어오면 POSE_FRAMES 에 장수만 적으면 켜져요.
 */
export const FRAME_MS = 200;
/** 답이 나온 자세는 이 횟수만큼 돌고 기본 자세로 돌아가요(듣는 중·생각 중은 그 단계가 끝날 때까지 돌아요) */
export const ANSWER_CYCLES = 3;
/** 단계 자세(듣는 중·생각 중)는 너무 오래 돌지 않게 이 횟수까지만 돌아요 */
export const PHASE_MAX_CYCLES = 25;
/** 상담가별·자세별 프레임 장수(3 또는 4). 처음 적용 대상: 기쁨·응원(cheer), 듣는 중(listen), 생각 중(think) */
export const POSE_FRAMES: Record<string, Partial<Record<PoseId, 3 | 4>>> = {
  dori: { cheer: 4 }, // 2027-01-02 아스트로 제작 dori-cheer-1~4
};

/** 한 바퀴의 프레임 번호 순서 */
export function frameOrder(count: number): number[] {
  if (count >= 4) return [1, 2, 3, 4, 3, 2];
  if (count === 3) return [1, 2, 3, 2];
  return [];
}

/** 한 바퀴 분량의 그림 경로. 프레임이 없으면 null */
export function framesFor(scene: string, pose: PoseId | null | undefined): string[] | null {
  const name = /\/images\/counselors\/([a-z]+)\.webp$/.exec(scene)?.[1];
  const count = name && pose ? POSE_FRAMES[name]?.[pose] : undefined;
  if (!name || !pose || !count) return null;
  return frameOrder(count).map((n) => `/images/counselors/mood/${name}-${pose}-${n}.webp`);
}

/** 단계 자세(듣는 중·생각 중)인가: 답 하나에 묶이지 않고 그 단계가 끝날 때까지 돌아요 */
export const isPhasePose = (p: PoseId | null | undefined) => p === "listen" || p === "think";

/** 자세 시트 9종(기본 인사·듣는 중·생각 중·놀람·기쁨·응원·위로·설명 중·졸림·하품·배웅 인사)의 코드 이름 */
export const FRAME_TARGET_POSES: PoseId[] = ["greet", "listen", "think", "surprise", "cheer", "sad", "explain", "sleepy", "bye"];

/** 자세 시스템이 적용되는 상담가 5명(특징은 실제 자산 public/images/counselors/<key>.webp 기준. 2027-01-02 재홍 정정): 대화방 이름 → 그림 파일에 쓰는 이름 (프리미엄 도리는 도리와 같은 캐릭터라 별도 제작 없이 도리를 써요) */
export const POSE_CHARACTERS = [
  { name: "도리", key: "dori", note: "파란 수달, 동그란 안경, 초승달 머리장식, 남색 한복" },
  { name: "룡이", key: "dragon", note: "노란 용, 뿔, 안경, 흰 구름 목도리, 어두운 조끼" },
  { name: "보름이", key: "rabbit", note: "흰 토끼, 긴 귀, 꽃 머리띠, 안경, 연보라 한복" },
  { name: "몽실이", key: "panda", note: "판다, 빨간 리본, 안경, 크림·자주 한복" },
  { name: "호야", key: "fox", note: "주황 여우, 머리 위 나뭇잎, 안경, 초록 조끼" },
] as const;

/** 프레임 그림이 아직 없는 자세 목록(상담가별). 아스트로 제작 요청용 */
export const missingFrames = (name: string): PoseId[] => FRAME_TARGET_POSES.filter((p) => !POSE_FRAMES[name]?.[p]);
/** 정지 그림이 아직 없는 자세 목록(상담가별) */
export const missingStills = (name: string): PoseId[] => FRAME_TARGET_POSES.filter((p) => !(POSE_AVAILABLE[name] ?? []).includes(p));
