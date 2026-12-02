/*
 * 책 본문의 굵은 강조(**…**) 정리. 화면에서 보라색 밑줄(하이라이트)로 보이는 부분이에요.
 * AI 가 가끔 첫째·둘째·셋째 중 하나에만 줄을 긋거나, 낱말 하나에 줄을 긋는 일이 있어서 화면에 내보내기 전에 한 번 걸러요.
 * 원칙: 문단마다 핵심 한 구절만. 예외: 모든 줄에 같은 모양으로 붙은 목록 머리말(- **이름** · 설명)은 그대로 둬요.
 */

const SPAN = /\*\*([^*]+)\*\*/g;
const ORDINAL = /첫째|둘째|셋째|넷째|다섯째|첫 번째|두 번째|세 번째|네 번째|[①②③④⑤⑥⑦⑧⑨]/g;
const bare = (s: string) => s.replace(/\s/g, "").length;
const unwrap = (s: string) => s.replace(SPAN, "$1");

/** 이보다 짧은 구절은 핵심 문장이 아니라 낱말이라 강조하지 않아요 */
export const MIN_BOLD = 5;
/** 이보다 긴 구절은 문장 여러 개를 통째로 긋는 거라 강조하지 않아요 */
export const MAX_BOLD = 90;
/** 소제목 하나에 남기는 굵은 구절 수 */
export const MAX_BOLD_PER_SECTION = 3;

function tidyParagraph(p: string): string {
  const spans = [...p.matchAll(SPAN)];
  if (spans.length === 0) return p;
  // 나열(첫째·둘째… / ①②…)이 들어 있으면 하나에만 줄을 긋는 일이 생기므로 모두 뺀다
  if ((p.match(ORDINAL) ?? []).length >= 2) return unwrap(p);
  // 낱말·너무 긴 구절은 뺀다
  let out = p.replace(SPAN, (m, inner: string) => (bare(inner) < MIN_BOLD || bare(inner) > MAX_BOLD ? inner : m));
  // 문단마다 핵심 한 구절만(가장 긴 것)
  const left = [...out.matchAll(SPAN)];
  if (left.length > 1) {
    const keep = left.reduce((a, b) => (bare(b[1]) > bare(a[1]) ? b : a));
    out = out.replace(SPAN, (m) => (m === keep[0] ? m : m.slice(2, -2)));
    // 같은 구절이 두 번 나온 경우를 대비해 한 번만 남긴다
    let seen = false;
    out = out.replace(SPAN, (m) => (seen ? m.slice(2, -2) : ((seen = true), m)));
  }
  return out;
}

function tidyBlock(block: string): { text: string; counted: boolean } {
  const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length > 0 && lines.every((l) => l.startsWith("- "))) {
    const withBold = lines.filter((l) => /\*\*[^*]+\*\*/.test(l)).length;
    if (withBold === 0) return { text: block, counted: false };
    // 모든 줄에 붙어 있으면 목록 머리말이라 그대로, 일부에만 붙어 있으면 모두 뺀다
    return { text: withBold === lines.length ? block : unwrap(block), counted: false };
  }
  return { text: tidyParagraph(block), counted: true };
}

/** 소제목 본문 전체에서 어색한 강조를 정리해요. 글자는 하나도 바꾸지 않고 ** 표시만 뺍니다. */
export function tidyBold(text: string): string {
  if (!text.includes("**")) return text;
  const blocks = text.split(/(\n{2,})/);
  let used = 0;
  return blocks
    .map((b) => {
      if (/^\n+$/.test(b) || !b.includes("**")) return b;
      const t = tidyBlock(b);
      if (!t.counted) return t.text;
      const n = (t.text.match(SPAN) ?? []).length;
      if (n > 0 && used >= MAX_BOLD_PER_SECTION) return unwrap(t.text);
      used += n;
      return t.text;
    })
    .join("");
}
