/*
 * 프리미엄 사주서 읽기 집계. 사람이 아니라 '건수'만 세요: 어느 쪽(1~20)에서 얼마나 읽혔는지만 남기고,
 * 회원 번호·방문자 ID·생년월일·상담 내용·결제 정보는 받지도 저장하지도 않아요. 90일이 지난 집계는 지워요.
 */
import type { StorageLike } from "./drawCounter";

export const READ_KINDS = ["open", "view", "scroll", "dwell", "resume", "complete"] as const;
export type ReadKind = (typeof READ_KINDS)[number];

export const SCROLL_STEPS = [25, 50, 75, 100] as const;
/** 머문 시간 구간(초): 1 = 10초~, 2 = 30초~, 3 = 1분~, 4 = 2분~, 5 = 3분~ */
export const DWELL_EDGES = [10, 30, 60, 120, 180] as const;
export const DWELL_LABELS = ["10초 미만", "10~30초", "30초~1분", "1~2분", "2~3분", "3분 이상"] as const;
export const READ_RETAIN_DAYS = 90;

export interface ReadStat {
  kind: ReadKind;
  /** 쪽 번호(1~20). 사주서를 연 것·끝까지 읽은 것처럼 쪽과 상관없는 건 0 */
  chapter: number;
  /** scroll: 25/50/75/100, dwell: 1~5, 그 밖에는 0 */
  bucket: number;
}

export function dwellBucket(seconds: number): number {
  let b = 0;
  DWELL_EDGES.forEach((e, i) => {
    if (seconds >= e) b = i + 1;
  });
  return b;
}

/** 화면을 얼마나 내려 읽었는지(0~1)에서 넘은 가장 큰 단계. 25% 미만이면 null */
export function scrollStep(progress: number): 25 | 50 | 75 | 100 | null {
  const p = Math.max(0, Math.min(1, progress)) * 100;
  let hit: 25 | 50 | 75 | 100 | null = null;
  for (const s of SCROLL_STEPS) if (p >= s - 0.5) hit = s;
  return hit;
}

/** 서버가 받는 값만 통과시켜요. 정해진 종류·숫자 범위 밖이면 null */
export function cleanReadStat(body: unknown): ReadStat | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as { kind?: unknown; chapter?: unknown; bucket?: unknown };
  if (typeof b.kind !== "string" || !(READ_KINDS as readonly string[]).includes(b.kind)) return null;
  const kind = b.kind as ReadKind;
  const chapter = typeof b.chapter === "number" && Number.isInteger(b.chapter) ? b.chapter : -1;
  const bucket = typeof b.bucket === "number" && Number.isInteger(b.bucket) ? b.bucket : -1;
  const perChapter = kind === "view" || kind === "scroll" || kind === "dwell" || kind === "resume";
  if (perChapter ? chapter < 1 || chapter > 20 : chapter !== 0) return null;
  if (kind === "scroll") return (SCROLL_STEPS as readonly number[]).includes(bucket) ? { kind, chapter, bucket } : null;
  if (kind === "dwell") return bucket >= 1 && bucket <= DWELL_EDGES.length ? { kind, chapter, bucket } : null;
  return bucket === 0 ? { kind, chapter, bucket } : null;
}

/* ───────── 이어 읽기: 이 기기에만 저장해요 (서버로 보내지 않아요) ───────── */
export const RESUME_KEY = "wanna500:premium-resume:v1";
const RESUME_DAYS = 7;

export function saveResume(storage: StorageLike | null, no: number, today: string): void {
  try {
    if (!Number.isInteger(no) || no < 2 || no > 20) return;
    storage?.setItem(RESUME_KEY, `${no}|${today}`);
  } catch {
    /* 저장 실패는 무시 */
  }
}

export function readResume(storage: StorageLike | null, today: string): number | null {
  try {
    const raw = storage?.getItem(RESUME_KEY) ?? "";
    const [n, d] = raw.split("|");
    const no = Number(n);
    if (!Number.isInteger(no) || no < 2 || no > 20 || !/^\d{4}-\d{2}-\d{2}$/.test(d ?? "")) return null;
    const gap = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86_400_000;
    return gap >= 0 && gap <= RESUME_DAYS ? no : null;
  } catch {
    return null;
  }
}

/* ───────── 관리자 집계 ───────── */
export interface ReadRow { day: string; kind: string; chapter: number; bucket: number; n: number }
export interface ChapterRead { chapter: number; views: number; scroll: Record<25 | 50 | 75 | 100, number>; dwell: number[]; resumes: number }
export interface ReadSummary { opens: number; resumes: number; completes: number; completeRate: number | null; chapters: ChapterRead[] }

export function summarizeReads(rows: ReadRow[]): ReadSummary {
  const sum = (kind: string) => rows.filter((r) => r.kind === kind).reduce((a, r) => a + r.n, 0);
  const opens = sum("open");
  const completes = sum("complete");
  const chapters: ChapterRead[] = Array.from({ length: 20 }, (_, i) => ({
    chapter: i + 1,
    views: 0,
    scroll: { 25: 0, 50: 0, 75: 0, 100: 0 },
    dwell: Array.from({ length: DWELL_EDGES.length }, () => 0),
    resumes: 0,
  }));
  for (const r of rows) {
    const c = chapters[r.chapter - 1];
    if (!c) continue;
    if (r.kind === "view") c.views += r.n;
    else if (r.kind === "resume") c.resumes += r.n;
    else if (r.kind === "scroll" && (SCROLL_STEPS as readonly number[]).includes(r.bucket)) c.scroll[r.bucket as 25 | 50 | 75 | 100] += r.n;
    else if (r.kind === "dwell" && r.bucket >= 1 && r.bucket <= DWELL_EDGES.length) c.dwell[r.bucket - 1] += r.n;
  }
  return { opens, resumes: sum("resume"), completes, completeRate: opens > 0 ? Math.round((completes / opens) * 1000) / 10 : null, chapters };
}
