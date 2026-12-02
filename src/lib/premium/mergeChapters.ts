import type { BookSection, PartnerImageView, PremiumReportView } from "./types";

/** 두 번째 요청으로 받은 새 본문을 쪽 번호에 맞춰 리포트에 끼워 넣어요. */
/** 3쪽(먼저 결론부터)의 결론 글. 뒤 묶음의 19쪽 풀이가 같은 방향으로 쓰이게 넘겨 줘요. */
export function conclusionOf(report: PremiumReportView | null | undefined): string | undefined {
  const body = report?.book.find((p) => p.key === "concernTop")?.sections.find((x) => x.heading === "먼저 결론부터")?.body;
  return body ? body.slice(0, 1400) : undefined;
}

export function mergeChapters(report: PremiumReportView, replaced: Record<string, BookSection[]> | undefined): PremiumReportView {
  if (!replaced || Object.keys(replaced).length === 0) return report;
  // 마지막 당부 쪽의 계산 카드(슬로건·부적)는 AI 가 장을 다시 써도 그대로 앞에 둬요.
  const keep = (p: PremiumReportView["book"][number]) => (p.key === "lucky" ? p.sections.filter((s) => s.heading === "한 줄 슬로건" || s.heading === "개운 부적 카드") : []);
  return { ...report, book: report.book.map((p) => (replaced[String(p.no)] ? { ...p, sections: [...keep(p), ...replaced[String(p.no)]] } : p)) };
}

/** 나머지 장 묶음(2~4번)을 쪽 순서대로 이어서 받아요. 묶음이 올 때마다 onPart 로 알려 줘서 화면에 바로 끼워 넣을 수 있어요. 실패한 묶음은 건너뛰고, 그 묶음의 장은 비정상 풀이(abnormal)로 알려요. */
export async function fetchRestChapters(
  body: unknown,
  signal?: AbortSignal,
  onPart?: (replaced: Record<string, BookSection[]>, abnormal: number[], note?: string) => void,
  batches: number[] = [2, 3, 4],
): Promise<{ replaced: Record<string, BookSection[]> | null; aiNotice: boolean; abnormal: number[] }> {
  const all: Record<string, BookSection[]> = {};
  const abnormalAll: number[] = [];
  let aiNotice = false;
  for (const chapterBatch of batches) {
    if (signal?.aborted) break;
    try {
      const res = await fetch("/api/premium", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...(body as object), chapterBatch }),
        signal,
      });
      if (!res.ok) {
        aiNotice = true;
        continue;
      }
      const data = (await res.json().catch(() => null)) as { replaced?: Record<string, BookSection[]>; aiNotice?: boolean; abnormalPages?: number[]; abnormalNote?: string } | null;
      if (!data) {
        aiNotice = true;
        continue;
      }
      if (data.aiNotice === true) aiNotice = true;
      const ab = Array.isArray(data.abnormalPages) ? data.abnormalPages.filter((n) => Number.isInteger(n)) : [];
      abnormalAll.push(...ab);
      if (data.replaced && Object.keys(data.replaced).length > 0) Object.assign(all, data.replaced);
      if ((data.replaced && Object.keys(data.replaced).length > 0) || ab.length > 0) onPart?.(data.replaced ?? {}, ab, data.abnormalNote);
    } catch {
      aiNotice = true;
    }
  }
  return { replaced: Object.keys(all).length > 0 ? all : null, aiNotice, abnormal: abnormalAll };
}

/** "이 장 다시 받기"(무료): 지정한 장만 다시 받아요. 성공한 장은 replaced 로, 아직 비정상인 쪽은 abnormal 로 돌아와요. 요청 자체가 실패하면 null */
export async function retryChapters(
  body: unknown,
  keys: string[],
  signal?: AbortSignal,
): Promise<{ replaced: Record<string, BookSection[]>; abnormal: number[]; note?: string; error?: string } | null> {
  try {
    const res = await fetch("/api/premium", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...(body as object), retryKeys: keys }),
      signal,
    });
    const data = (await res.json().catch(() => null)) as { replaced?: Record<string, BookSection[]>; abnormalPages?: number[]; abnormalNote?: string; error?: string } | null;
    if (!res.ok) return { replaced: {}, abnormal: [], error: data?.error ?? "다시 받지 못했어. 잠시 뒤에 다시 눌러 줘." };
    if (!data) return null;
    return { replaced: data.replaced ?? {}, abnormal: Array.isArray(data.abnormalPages) ? data.abnormalPages : [], note: data.abnormalNote };
  } catch {
    return null;
  }
}

/** 비정상 풀이 쪽 번호를 합치거나(add) 고쳐진 쪽을 빼요(fixed). */
export function withAbnormal(report: PremiumReportView, add: number[] = [], fixed: number[] = [], note?: string): PremiumReportView {
  const set = new Set([...(report.abnormalPages ?? []), ...add]);
  fixed.forEach((n) => set.delete(n));
  const pages = [...set].sort((x, y) => x - y);
  return { ...report, abnormalPages: pages, ...(note ? { abnormalNote: note } : {}) };
}

/** 연애·결혼운 쪽에 붙일 "운명의 짝" 이미지와 프로필을 받아요. 만 20세 미만·잠금이면 null, 이미지만 실패하면 프로필만 와요. (풀이는 그대로 나가요) */
export async function fetchPartnerImage(body: unknown, signal?: AbortSignal, attempt = 0, retryDelayMs = 4000): Promise<PartnerImageView | null> {
  try {
    const res = await fetch("/api/premium/partner-image", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      image?: { src?: string; notice?: string; alt?: string } | null;
      profile?: Array<{ label?: unknown; tags?: unknown }>;
      title?: unknown;
      card?: Record<string, unknown> | null;
      reason?: unknown;
    } | null;
    if (!data || typeof data.title !== "string" || !Array.isArray(data.profile)) return null;
    const profile = data.profile
      .filter((r): r is { label: string; tags: string[] } => typeof r.label === "string" && Array.isArray(r.tags) && r.tags.every((t) => typeof t === "string"))
      .map((r) => ({ label: r.label, tags: r.tags.slice(0, 4) }));
    const img = data.image;
    const src = img && typeof img.src === "string" && (img.src.startsWith("data:image/") || /^https:\/\/[^\s]+\/storage\/v1\/object\/public\/partner-images\//.test(img.src)) ? img.src : null;
    // 이미지 모델이 잠깐 실패한 경우에는 한 번만 더 시도해요.
    if (!src && data.reason === "failed" && attempt < 1 && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, retryDelayMs));
      if (!signal?.aborted) {
        const again = await fetchPartnerImage(body, signal, attempt + 1, retryDelayMs);
        if (again?.src) return again;
      }
    }
    if (!src && profile.length === 0) return null;
    const c = data.card;
    const card = c && ["typeName", "link", "when", "whenNote", "where"].every((k) => typeof c[k] === "string") ? (c as unknown as NonNullable<PartnerImageView["card"]>) : undefined;
    return { src, notice: img?.notice ?? "AI가 만든 가상의 인물, 참고용 상상도", alt: data.title, title: data.title, profile, ...(card ? { card } : {}) };
  } catch {
    return null;
  }
}
