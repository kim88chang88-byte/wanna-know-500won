/** 상담가 표정(분위기): 답을 쓴 도리가 하나 고르면 화면 속 상담가 그림이 그 표정으로 바뀌어요. base 는 평소 그림. */
export const MOODS = [
  { id: "laugh", hint: "축하·좋은 소식·가벼운 웃음을 같이 나눌 때(폭소)" },
  { id: "sad", hint: "힘든 이야기·이별·서운함에 같이 마음 아파하며 위로할 때" },
  { id: "stern", hint: "조심·주의·피해야 할 일을 분명히 짚어 줄 때(정색)" },
  { id: "cheer", hint: "도전·시험·일을 응원하고 격려할 때(주먹 응원)" },
  { id: "explain", hint: "방법·근거를 풀어서 설명해 줄 때(손짓)" },
  { id: "think", hint: "판단 기준을 같이 따져 보거나 고민하며 되물을 때(턱 괴기)" },
  { id: "surprise", hint: "예상 밖의 이야기·놀라운 소식에 깜짝 놀랄 때(두 손으로 볼 감싸기). 가벼운 놀람에만" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];
export const MOOD_IDS: string[] = MOODS.map((m) => m.id);

/** 모르는 값이거나 base·none 이면 null (= 평소 표정) */
export function cleanMood(v: unknown): MoodId | null {
  return typeof v === "string" && MOOD_IDS.includes(v) ? (v as MoodId) : null;
}

/** 위기·위험 답은 웃거나 정색하는 표정을 쓰지 않아요. */
export function fitMood(mood: MoodId | null | undefined, risk: boolean | undefined): MoodId | null {
  if (!mood) return null;
  if (risk) return mood === "sad" ? "sad" : null;
  return mood;
}

/** 표정 그림이 있는 상담가별 목록. 없는 표정은 평소 그림을 써요. */
export const MOOD_AVAILABLE: Record<string, MoodId[]> = {
  dori: ["laugh", "sad", "stern", "cheer", "explain", "think"],
  fox: ["laugh", "sad", "stern", "cheer", "explain", "think"],
  panda: ["laugh", "sad", "stern", "cheer", "explain", "think"],
  rabbit: ["laugh", "sad", "stern", "cheer", "explain", "think"],
  dragon: ["laugh", "sad", "stern", "cheer", "explain", "think"],
  premium: ["laugh", "sad", "stern", "cheer", "explain", "think"],
};

/**
 * 그림이 실제로 있는 표정만 AI 가 고를 수 있게 해요. (없는 표정을 골라 평소 그림으로 돌아가는 일을 줄여요)
 * 새 표정 그림이 MOOD_AVAILABLE 에 들어가면 자동으로 선택지에 더해져요.
 */
export const AI_MOODS = MOODS.filter((m) => Object.values(MOOD_AVAILABLE).some((a) => a.includes(m.id)));

/** 상담가 그림 경로(/images/counselors/<name>.webp)와 표정으로, 보여 줄 그림 경로를 정해요. */
export function moodScene(scene: string, mood: string | null | undefined): string {
  const m = /\/images\/counselors\/([a-z]+)\.webp$/.exec(scene);
  const name = m?.[1];
  const id = cleanMood(mood);
  if (!name || !id || !(MOOD_AVAILABLE[name] ?? []).includes(id)) return scene;
  return `/images/counselors/mood/${name}-${id}.webp`;
}
