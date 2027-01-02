/*
 * 다른 사람의 "관계"(엄마·친구·연인)와 "이름·별명"을 따로 다뤄요.
 * - 관계는 3인칭으로만 써요("엄마는", "엄마의"). 부르는 말(아·야)로 쓰지 않아요. (relationWords 규칙)
 * - 이름·별명은 부를 때 써도 돼요.
 * - 저장은 예전처럼 label 한 칸에도 남겨요: 둘 다 있으면 "순자(엄마)", 하나만 있으면 그 말. 새 칸(relation)이 없는 DB에서도 같은 값으로 읽혀요.
 */
import { isRelationLabel } from "@/lib/relationWords";

export const MAX_RELATION = 8;
export const MAX_NICKNAME = 10;

export interface PersonName {
  relation: string | null;
  nickname: string | null;
}

function tidy(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f<>(){}]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
  return s.length > 0 ? s : null;
}
export const cleanRelation = (v: unknown) => tidy(v, MAX_RELATION);
export const cleanNickname = (v: unknown) => tidy(v, MAX_NICKNAME);

/** 화면·목록에 보여 줄 이름: 둘 다 있으면 "순자(엄마)", 하나면 그대로, 없으면 빈 글 */
export function composeLabel(p: Partial<PersonName>): string {
  const r = p.relation?.trim() || "";
  const n = p.nickname?.trim() || "";
  if (r && n) return `${n}(${r})`;
  return n || r;
}

/** 예전에 한 칸(label)으로 저장한 값을 둘로 나눠요. "엄마" → 관계, "민수" → 이름, "순자(엄마)" → 둘 다 */
export function splitLabel(label: string | null | undefined): PersonName {
  const t = (label ?? "").replace(/\s+/g, " ").trim();
  if (!t) return { relation: null, nickname: null };
  const m = /^(.+?)\s*\(([^()]+)\)$/.exec(t);
  if (m && isRelationLabel(m[2])) return { nickname: m[1].trim() || null, relation: m[2].trim() };
  if (isRelationLabel(t)) return { relation: t, nickname: null };
  return { relation: null, nickname: t };
}

/** 저장된 label 과 (있다면) relation 칸을 합쳐 둘로 읽어요. relation 칸이 없어도 label 만으로 같은 결과가 나와요. */
export function resolvePersonName(label: string | null | undefined, relationCol?: unknown): PersonName {
  const base = splitLabel(label);
  const rel = cleanRelation(relationCol);
  const relation = rel ?? base.relation;
  const nickname = base.nickname && base.nickname !== relation ? base.nickname : null;
  return { relation, nickname };
}

/** AI·풀이 글에 쓸 짧은 이름: 이름·별명이 있으면 그것, 없으면 관계 말(호명에는 쓰이지 않아요) */
export const shortName = (p: PersonName): string | null => p.nickname || p.relation || null;
