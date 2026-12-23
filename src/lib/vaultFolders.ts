import { kstDay } from "@/lib/db/kst";

/** 보관함 폴더: 풀이를 주제별로 묶어요. (궁합은 따로) */

export interface FolderMeta {
  key: string;
  name: string;
  emoji: string;
  color: string;
  /** 폴더 타일에 보여 줄 동그란 얼굴 그림 (랜딩 카드 그림에서 얼굴 부분을 확대해요) */
  face: { src: string; pos: string; zoom: number };
}

export const FOLDERS: FolderMeta[] = [
  { key: "study", name: "2027 신년운", emoji: "🎍", color: "#d97a1e", face: { src: "/images/scene-dori.webp", pos: "50% 38%", zoom: 1.9 } },
  { key: "general", name: "종합운", emoji: "🔮", color: "#a8641a", face: { src: "/images/counselors/mood/dori-explain.webp", pos: "50% 40%", zoom: 1.1 } },
  { key: "love", name: "연애운", emoji: "💗", color: "#e0587a", face: { src: "/images/scene-panda.webp", pos: "50% 45%", zoom: 1.8 } },
  { key: "marriage", name: "결혼운", emoji: "💍", color: "#d6577a", face: { src: "/images/counselors/mood/panda-cheer.webp", pos: "50% 40%", zoom: 1.1 } },
  { key: "money", name: "재물운", emoji: "💰", color: "#c9961a", face: { src: "/images/scene-rabbit.webp", pos: "50% 38%", zoom: 1.9 } },
  { key: "success", name: "성공운", emoji: "🏆", color: "#6a5acd", face: { src: "/images/scene-dragon.webp", pos: "47% 22%", zoom: 2.1 } },
  { key: "health", name: "건강운", emoji: "🌿", color: "#2f9e6e", face: { src: "/images/scene-fox.webp", pos: "50% 30%", zoom: 2.0 } },
  { key: "compat", name: "둘의 궁합", emoji: "💞", color: "#c2569a", face: { src: "/images/scene-pair.webp", pos: "50% 40%", zoom: 1.5 } },
];

export const ALL_FOLDER: FolderMeta = { key: "all", name: "전체", emoji: "🗂️", color: "#a8641a", face: { src: "/images/counselors/group.webp", pos: "50% 40%", zoom: 1 } };

export interface FolderRow {
  topic: string;
  title: string;
  created_at: string;
  summary?: string | null;
}

export function folderOf(r: { topic: string; title: string }): FolderMeta {
  if (r.title.startsWith("둘의 궁합")) return FOLDERS[FOLDERS.length - 1];
  return FOLDERS.find((f) => f.key === r.topic) ?? FOLDERS[1];
}

export function folderByKey(key: string): FolderMeta {
  return key === "all" ? ALL_FOLDER : FOLDERS.find((f) => f.key === key) ?? ALL_FOLDER;
}

export interface FolderInfo {
  meta: FolderMeta;
  count: number;
  /** 가장 최근에 저장한 날 (KST, "12월 6일") */
  latest: string;
}

function mdLabel(iso: string): string {
  const d = kstDay(new Date(iso));
  return `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;
}

/** 풀이가 있는 폴더만, 개수가 많은 순(같으면 정의 순)으로. */
export function listFolders(rows: FolderRow[]): FolderInfo[] {
  const m = new Map<string, { n: number; t: number; iso: string }>();
  for (const r of rows) {
    const t = new Date(r.created_at).getTime();
    if (Number.isNaN(t)) continue;
    const k = folderOf(r).key;
    const cur = m.get(k);
    if (!cur) m.set(k, { n: 1, t, iso: r.created_at });
    else {
      cur.n++;
      if (t > cur.t) { cur.t = t; cur.iso = r.created_at; }
    }
  }
  return FOLDERS.filter((f) => m.has(f.key))
    .map((meta) => ({ meta, count: m.get(meta.key)!.n, latest: mdLabel(m.get(meta.key)!.iso) }))
    .sort((a, b) => b.count - a.count);
}

/** 폴더(또는 전체)와 검색어로 거르고 정렬해요. */
export function filterRows<T extends FolderRow>(rows: T[], folder: string, q: string, oldestFirst: boolean): T[] {
  const needle = q.trim().toLowerCase();
  const out = rows.filter((r) => {
    if (folder !== "all" && folderOf(r).key !== folder) return false;
    if (!needle) return true;
    return `${r.title} ${folderOf(r).name} ${r.summary ?? ""}`.toLowerCase().includes(needle);
  });
  const sorted = [...out].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  return oldestFirst ? sorted : sorted.reverse();
}

/** "2026년 12월" 같은 월 제목. */
export function monthLabel(iso: string): string {
  const d = kstDay(new Date(iso));
  return `${d.slice(0, 4)}년 ${Number(d.slice(5, 7))}월`;
}

/** 순서를 지키며 월별로 묶어요. */
export function groupByMonth<T extends { created_at: string }>(rows: T[]): Array<{ label: string; rows: T[] }> {
  const out: Array<{ label: string; rows: T[] }> = [];
  for (const r of rows) {
    const label = monthLabel(r.created_at);
    const last = out[out.length - 1];
    if (last && last.label === label) last.rows.push(r);
    else out.push({ label, rows: [r] });
  }
  return out;
}

/** "오늘" · "어제" · "12일 전" (한국 날짜 기준) */
export function agoLabel(iso: string, now: Date = new Date()): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  const n = Math.round((Date.parse(kstDay(now)) - Date.parse(kstDay(t))) / 86_400_000);
  return n <= 0 ? "오늘" : n === 1 ? "어제" : `${n}일 전`;
}

/** 지금 보는 풀이보다 먼저 본 같은 주제(폴더)의 가장 가까운 풀이. 없으면 null */
export function previousOf<T extends FolderRow & { id: string; premium?: boolean }>(rows: T[], cur: { id: string; created_at: string }): T | null {
  const me = rows.find((r) => r.id === cur.id);
  if (!me) return null;
  const at = new Date(cur.created_at).getTime();
  const older = rows.filter((r) => r.id !== cur.id && folderOf(r).key === folderOf(me).key && Boolean(r.premium) === Boolean(me.premium) && new Date(r.created_at).getTime() < at);
  return older.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0] ?? null;
}
