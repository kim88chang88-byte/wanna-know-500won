import { BODY_GROUPS, BODY_IMG, STATE_SHORT, STATE_TEXT, bodyWhy, topBodyPicks, type BodyEl, type BodyState } from "@/lib/premium/bodyMap";
import type { ElementView } from "@/lib/premium/types";

/** 오행별 표시 색 (밝은 바탕 위) */
const COLOR: Record<BodyEl, string> = { 목: "#3fa66b", 화: "#e5484d", 토: "#d9a21b", 금: "#8a9bb0", 수: "#3b82f6" };
const STATE_COLOR: Record<BodyState, string> = { fill: "#1d4ed8", rest: "#be123c", ok: "#666666" };

/** 작은 지도의 폭(그림은 원래 비율 그대로 그려요) */
const COMPACT_W = 150;
/** 큰 지도 상자(1000:908)의 높이를 그림이 꽉 채우도록, 그림의 가로 폭과 위치(%)를 비율로 계산해요 */
const IMG_W = (100 * (BODY_IMG.w / BODY_IMG.h)) / (1000 / 908);
const IMG_LEFT = (100 - IMG_W) / 2;
/** 핀 모양 표시: 핀 끝(아래 뾰족한 곳)이 장기 위치에 오도록 놓아요 */
const PIN_TIP_Y = 29;
/** 큰 지도의 부위 점 크기(px) */
const DOT = 4.5;
const px = (x: number) => IMG_LEFT + (IMG_W * x) / BODY_IMG.w;
const py = (y: number) => (100 * y) / BODY_IMG.h;

/** 인체 그림 위에 오행 장부를 표시하는 지도. compact 이면 라벨 없이 색 점만 그려요. */
export default function BodyFigure({ states, focus, compact = false, numbers: numbersProp }: { states: Partial<Record<BodyEl, BodyState>>; focus?: BodyEl | null; compact?: boolean; numbers?: Partial<Record<BodyEl, number>> }) {
  // 큰 지도는 표시된 부위마다 1, 2, 3… 번호를 붙여 핀과 라벨을 이어 줘요
  const autoNumbers: Partial<Record<BodyEl, number>> = {};
  BODY_GROUPS.filter((g) => states[g.el]).forEach((g, i) => { autoNumbers[g.el] = i + 1; });
  const numbers = numbersProp ?? (compact ? undefined : autoNumbers);
  return (
    <div
      data-testid={compact ? "body-figure-mini" : "body-figure"}
      className="relative mx-auto w-full overflow-hidden rounded-2xl bg-white"
      style={{ aspectRatio: compact ? `${BODY_IMG.w} / ${BODY_IMG.h}` : "1000 / 908", maxWidth: compact ? COMPACT_W : 440 }}
      role="img"
      aria-label="오행 장부 지도: 기운별로 챙기면 좋은 몸의 곳"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/body-map.webp"
        alt=""
        width={BODY_IMG.w}
        height={BODY_IMG.h}
        className={`absolute top-0 h-full ${compact ? "object-fill" : "object-contain"}`}
        style={compact ? { left: 0, width: "100%" } : { left: `${IMG_LEFT}%`, width: `${IMG_W}%` }}
      />
      {BODY_GROUPS.map((g) => {
        const st = states[g.el];
        if (!st) return null;
        if (numbers && !numbers[g.el]) return null;
        const c = COLOR[g.el];
        const map = (x: number, y: number) => (compact ? { x: (100 * x) / BODY_IMG.w, y: py(y) } : { x: px(x), y: py(y) });
        return (
          <span key={g.el}>
            {g.marks.map(([x, y], i) => {
              const p = map(x, y);
              const pw = numbers ? (compact ? 17 : 20) : compact ? 11 : 16;
              const ph = (pw * 30) / 22;
              if (!compact) {
                // 큰 지도: 장기를 가리지 않도록 작은 점만 찍어요. 번호는 옆 라벨에서 확인해요.
                return (
                  <span
                    key={i}
                    aria-hidden="true"
                    className="absolute rounded-full"
                    style={{ left: `${p.x}%`, top: `${p.y}%`, width: DOT, height: DOT, transform: "translate(-50%, -50%)", background: c, boxShadow: "0 0 0 1.2px #fff" }}
                  >
                    {focus === g.el && <i className="absolute inset-[-5px] rounded-full border-2 border-amber-400 motion-safe:animate-ping" />}
                  </span>
                );
              }
              return (
                <span key={i}>
                <span
                  aria-hidden="true"
                  className="absolute rounded-full"
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: 4, height: 4, transform: "translate(-50%, -50%)", background: c, boxShadow: "0 0 0 1.5px #fff" }}
                />
                <span
                  aria-hidden="true"
                  className="absolute"
                  style={{ left: `${p.x}%`, top: `${p.y}%`, width: pw, height: ph, transform: `translate(-50%, -${(PIN_TIP_Y * ph) / 30}px)` }}
                >
                  <svg viewBox="0 0 22 30" width="100%" height="100%" className="drop-shadow-sm">
                    <path
                      d="M11 29 C11 29 1.5 17.5 1.5 10.5 A9.5 9.5 0 1 1 20.5 10.5 C20.5 17.5 11 29 11 29 Z"
                      fill={c}
                      fillOpacity={0.4}
                      stroke={c}
                      strokeWidth={st === "rest" ? 2.2 : 1.4}
                      strokeDasharray={st === "fill" ? "2.5 1.8" : undefined}
                    />
                    {numbers ? (
                      <>
                        <circle cx="11" cy="10.5" r="6.6" fill={c} />
                        <text x="11" y="13.4" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">{numbers[g.el]}</text>
                      </>
                    ) : (
                      <>
                        <circle cx="11" cy="10.5" r="4.2" fill={c} />
                        <circle cx="11" cy="10.5" r="1.7" fill="#fff" fillOpacity={0.9} />
                      </>
                    )}
                  </svg>
                  {focus === g.el && !compact && <i className="absolute left-0 top-0 h-full w-full rounded-full border-2 border-amber-400 motion-safe:animate-ping" />}
                </span>
                </span>
              );
            })}
          </span>
        );
      })}
      {!compact && (
        <>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            {BODY_GROUPS.map((g) => {
              if (!states[g.el]) return null;
              const [mx, my] = g.marks[0];
              const lx = g.side === "L" ? 27 : 73;
              return <line key={g.el} x1={`${lx}%`} y1={`${py(g.y)}%`} x2={`${px(mx)}%`} y2={`${py(my)}%`} stroke={COLOR[g.el]} strokeWidth="1.6" strokeLinecap="round" />;
            })}
          </svg>
          {BODY_GROUPS.map((g) => {
            const st = states[g.el];
            if (!st) return null;
            return (
              <div
                key={g.el}
                data-testid="body-label"
                className="absolute -translate-y-1/2 rounded-xl border-2 bg-white px-1.5 py-1 leading-tight"
                style={{ top: `${py(g.y)}%`, [g.side === "L" ? "left" : "right"]: "1.5%", width: "25%", borderColor: COLOR[g.el] }}
              >
                <p className="flex items-center gap-1 text-[12px] font-extrabold text-hanok-ink">
                  <i className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold not-italic text-white" style={{ background: COLOR[g.el] }}>{numbers?.[g.el]}</i>
                  <span className="truncate">{g.label}</span>
                </p>
                <p className="whitespace-nowrap text-[10.5px] font-bold" style={{ color: STATE_COLOR[st] }}>{STATE_SHORT[st]}</p>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

const BALANCE_ORDER: BodyEl[] = ["목", "화", "토", "금", "수"];

/** 그림 아래 여백용: 오행별 개수 막대와 평균선 */
function ElementBalance({ elements }: { elements: ElementView[] }) {
  const rows = BALANCE_ORDER.flatMap((el) => {
    const e = elements.find((x) => x.name === el);
    return e ? [{ el, count: e.count }] : [];
  });
  if (rows.length === 0) return null;
  const avg = elements.reduce((a, e) => a + e.count, 0) / elements.length;
  const max = Math.max(4, ...rows.map((r) => r.count), Math.ceil(avg));
  return (
    <div data-testid="body-balance" className="mt-2 rounded-xl bg-hanok-sand px-2.5 pb-2 pt-2">
      <p className="mb-1 text-[10.5px] font-extrabold text-hanok-brown">내 오행 균형</p>
      {rows.map(({ el, count }) => (
        <div key={el} className="my-1 flex items-center gap-1.5">
          <span className="w-3.5 text-[11px] font-extrabold" style={{ color: COLOR[el] }}>{el}</span>
          <div className="relative h-2 flex-1 rounded-full bg-white/80">
            <div className="h-full rounded-full" style={{ width: `${(100 * count) / max}%`, background: COLOR[el] }} />
            <i className="absolute -top-[2px] h-3 w-[1.5px] bg-hanok-brown" style={{ left: `${(100 * avg) / max}%` }} aria-hidden="true" />
          </div>
          <span className="w-3 text-right text-[11px] text-hanok-text">{count}</span>
        </div>
      ))}
      <p className="mt-1 text-[9.5px] text-hanok-muted">갈색 선 = 평균 {Math.round(avg * 10) / 10}개</p>
    </div>
  );
}

const CHIP: Record<BodyState, string> = { fill: "bg-hanok-ok-bg text-hanok-ok", rest: "bg-hanok-err-bg text-hanok-err", ok: "bg-hanok-sand text-hanok-muted" };

/** 500원 건강운 결과서용 작은 요약: 작은 인체 그림 + 챙길 곳 3가지 */
export function BodyPicks({ states, elements }: { states: Partial<Record<BodyEl, BodyState>>; elements?: ElementView[] }) {
  const picks = topBodyPicks(states);
  if (picks.length === 0) return null;
  const numbers: Partial<Record<BodyEl, number>> = {};
  picks.forEach(({ group }, i) => { numbers[group.el] = i + 1; });
  return (
    <section data-testid="story-body" aria-label="내 몸 기운 지도" className="rounded-2xl border border-hanok-line bg-white p-4">
      <p className="text-xs font-bold text-hanok-brown">내 몸 기운 지도</p>
      <div className="mt-2.5 flex items-stretch gap-3.5">
        <div className="w-[150px] shrink-0 self-start">
          <BodyFigure states={states} compact numbers={numbers} />
          {elements && elements.length > 0 && <ElementBalance elements={elements} />}
        </div>
        <ul className="min-w-0 flex-1 space-y-2.5">
          {picks.map(({ group: g, state }, i) => (
            <li key={g.el} className="flex items-start gap-2">
              <svg viewBox="0 0 22 30" className="mt-0.5 h-[27px] w-5 shrink-0" aria-hidden="true">
                <path d="M11 29 C11 29 1.5 17.5 1.5 10.5 A9.5 9.5 0 1 1 20.5 10.5 C20.5 17.5 11 29 11 29 Z" fill={COLOR[g.el]} fillOpacity={0.4} stroke={COLOR[g.el]} strokeWidth="1.4" />
                <circle cx="11" cy="10.5" r="6.6" fill={COLOR[g.el]} />
                <text x="11" y="13.4" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">{i + 1}</text>
              </svg>
              <div className="min-w-0">
                <p className="text-[13.5px] font-extrabold text-hanok-ink">
                  {g.area}
                  <span className={`ml-1.5 rounded-full px-2 py-px align-[1px] text-[10.5px] font-bold ${CHIP[state]}`}>{STATE_TEXT[state]}</span>
                </p>
                {elements && elements.length > 0 && <p data-testid="body-why" className="text-[11.5px] leading-relaxed text-hanok-muted">{bodyWhy(g.el, state, elements)}</p>}
                <p className="text-[12.5px] leading-relaxed text-hanok-text">{g.habit}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-hanok-muted">병이나 증상을 알려 주는 그림이 아니야. 생활 습관을 정할 때 참고하는 전통 오행 대응이고, 몸이 불편하면 꼭 전문가와 상담해 줘.</p>
    </section>
  );
}
