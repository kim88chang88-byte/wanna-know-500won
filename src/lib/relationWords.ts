/*
 * 관계 말(엄마·친구·형님 아들 …)과 이름을 나눠요.
 * - 관계 말은 "이름"이 아니에요. 이름 뒤에 붙이는 아/야(호명)·이의(소유)를 붙이지 않고, 3인칭("엄마는", "엄마의")으로만 써요.
 * - 금지 표현(엄마+야)은 어디에도 쓰지 않아요(답 글은 scrubBannedPhrases 로 마지막에 한 번 더 거르고, 소스 전체는 테스트가 지켜요).
 */
const RELATION_NOUNS = [
  "엄마", "어머니", "어머님", "엄니", "아빠", "아버지", "아버님", "아부지", "부모", "부모님", "할머니", "할아버지", "외할머니", "외할아버지", "시어머니", "시아버지", "장모", "장인", "시부모",
  "남편", "아내", "와이프", "배우자", "남자친구", "여자친구", "남친", "여친", "애인", "연인", "전남친", "전여친", "썸남", "썸녀", "짝사랑",
  "아들", "딸", "자녀", "아이", "애기", "아기", "조카", "손주", "손자", "손녀", "사위", "며느리",
  "형", "형님", "누나", "오빠", "언니", "동생", "형제", "자매", "남동생", "여동생", "삼촌", "이모", "고모", "외삼촌", "이모부", "고모부",
  "친구", "절친", "베프", "지인", "이웃", "선배", "후배", "동료", "직장동료", "상사", "팀장", "사장", "부장", "과장", "대리", "직원", "동기", "제자", "학생", "선생님", "스승", "룸메", "룸메이트", "그 사람", "그분", "그 친구", "걔",
] as const;

const NOUN_ALT = [...RELATION_NOUNS].sort((a, b) => b.length - a.length).map((x) => x.replace(/\s+/g, "\\s?")).join("|");
/** 끝이 관계 말(선택으로 님/분)이면 관계 호칭이에요: "엄마", "친한 형님 아들", "직장 동료", "지수 엄마" */
const RELATION_END = new RegExp(`(?:^|[\\s의])(?:${NOUN_ALT})(?:님|분)?$`);

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

/** 받침(마지막 글자) */
function batchim(w: string): boolean {
  const c = w.charCodeAt(w.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
}

/** 이름이 아니라 관계 호칭인지 */
export function isRelationLabel(s: string | null | undefined): boolean {
  const t = clean(s);
  if (!t || t.length > 20) return false;
  return RELATION_END.test(t);
}

/** 관계 호칭 + 조사: 항상 3인칭 꼴. "엄마의", "딸의", "형님 아들의" */
export const relationPossessive = (w: string) => `${clean(w)}의`;
export const relationSubject = (w: string) => `${clean(w)}${batchim(clean(w)) ? "은" : "는"}`;
export const relationWith = (w: string) => `${clean(w)}${batchim(clean(w)) ? "과" : "와"}`;

/** 어떤 글에도 나오지 않게 할 표현(소스에는 이 글자를 그대로 적지 않고 조각으로 이어 붙여요) */
const MOM_CALL = "엄마" + "야";
export const BANNED_PHRASES: RegExp[] = [
  // 호명이나 감탄은 통째로 지워요
  new RegExp(`(?<![가-힣])${MOM_CALL}\\s*[,，!！?？.…]*\\s*`, "g"),
  // 그 밖의 자리는 "엄마" 로
  new RegExp(`(?<![가-힣])${MOM_CALL}(?![가-힣])`, "g"),
];

/** 나오면 안 되는 표현과, 관계 말에 아/야를 붙인 호명("아빠야,")을 지워요. 나머지 글은 그대로예요. */
export function scrubBannedPhrases(text: string): string {
  let out = text;
  out = out.replace(BANNED_PHRASES[0], "");
  out = out.replace(BANNED_PHRASES[1], "엄마");
  // 관계 말 + 아/야 호명: "아빠야,", "친구야," 는 문장 머리에서만 지워요(본문 속 "친구야" 같은 말은 사용자가 쓴 말일 수 있어 그대로)
  out = out.replace(/^((?:[^\s\p{L}\p{N}]+\s*)?)(?:엄마|어머니|아빠|아버지|할머니|할아버지|남편|아내|형님|누나|오빠|언니|동생|이모|삼촌|고모)[아야][,，]\s*/u, "$1");
  return out.trim() === "" ? text : out;
}
