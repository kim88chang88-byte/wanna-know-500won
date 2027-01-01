/*
 * 카카오 채널 카드 전환 집계. 익명 방문 기록(사람 수)으로만 세요.
 * "누른 사람"이지 실제 친구 추가가 아니에요. 친구 추가는 카카오 채널 관리자센터의 친구 수 추이와 나란히 봐야 해요.
 */
export interface KakaoRow { place: string; views: number; clicks: number; rate: number | null }

const PLACES: Array<{ id: string; label: string; view: string | null; click: string }> = [
  { id: "result", label: "결과 끝 카드", view: "kakao_view_result", click: "kakao_add_result" },
  { id: "chat", label: "도란톡 카드", view: "kakao_view_chat", click: "kakao_add_chat" },
  { id: "vault", label: "보관함 카드", view: "kakao_view_vault", click: "kakao_add_vault" },
  { id: "menu", label: "메뉴 버튼", view: null, click: "kakao_add_menu" },
];

export interface KakaoSrcRow { src: string; views: number; clicks: number; rate: number | null }

/** 유입 경로(UTM·direct)별로 카드를 본 사람과 누른 사람. 본 사람이 많은 순 상위 n개 */
export function kakaoBySrc(rows: Array<{ src: string; event: string; n: number }>, top = 6): KakaoSrcRow[] {
  const m = new Map<string, { views: number; clicks: number }>();
  for (const r of rows) {
    if (r.event !== "kakao_view" && r.event !== "kakao_add") continue;
    const c = m.get(r.src) ?? { views: 0, clicks: 0 };
    if (r.event === "kakao_view") c.views += r.n;
    else c.clicks += r.n;
    m.set(r.src, c);
  }
  return [...m.entries()]
    .map(([src, c]) => ({ src, views: c.views, clicks: c.clicks, rate: c.views > 0 ? Math.round((c.clicks / c.views) * 1000) / 10 : null }))
    .sort((a, b) => b.views - a.views || b.clicks - a.clicks)
    .slice(0, top);
}

export function kakaoRates(rows: Array<{ src: string; event: string; n: number }>): { places: KakaoRow[]; total: KakaoRow } {
  const sum = (ev: string) => rows.filter((r) => r.event === ev).reduce((a, r) => a + r.n, 0);
  const rate = (v: number, c: number) => (v > 0 ? Math.round((c / v) * 1000) / 10 : null);
  const places = PLACES.map((p) => {
    const views = p.view ? sum(p.view) : 0;
    const clicks = sum(p.click);
    return { place: p.label, views, clicks, rate: p.view ? rate(views, clicks) : null };
  });
  // 옛 기록(kakao_add 만 있던 때)까지 포함한 전체 누름 수
  const total = { place: "전체", views: sum("kakao_view"), clicks: sum("kakao_add"), rate: rate(sum("kakao_view"), sum("kakao_add")) };
  return { places, total };
}
