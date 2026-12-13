import type { ElementKind, PremiumReportView } from "@/lib/premium/types";
import { RealityLight } from "./RealityLight";
import CompatCard from "./CompatCard";
import ConcernCard from "./ConcernCard";
import type { ReactNode } from "react";
import dynamic from "next/dynamic";

// 프리미엄 책은 코드가 커서, 프리미엄 풀이를 열 때만 받아요.
const PremiumBook = dynamic(() => import("./PremiumBook"));
import { elementOfChar, elEasyName as elName } from "@/lib/elementColor";
import ElementTile from "@/components/ElementTile";

const ELEMENT_STYLE: Record<ElementKind, { bar: string; chip: string }> = {
  wood: { bar: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-700" },
  fire: { bar: "bg-rose-500", chip: "bg-rose-50 text-rose-700" },
  earth: { bar: "bg-amber-500", chip: "bg-amber-50 text-amber-700" },
  metal: { bar: "bg-slate-400", chip: "bg-slate-100 text-slate-700" },
  water: { bar: "bg-blue-500", chip: "bg-blue-50 text-blue-700" },
  unknown: { bar: "bg-hanok-sand0", chip: "bg-hanok-sand text-hanok-ink" },
};

const CARD = "rounded-3xl bg-white border border-hanok-line p-5 sm:p-6 shadow-[0_2px_8px_rgba(120,80,20,0.08)]";
const H2 = "font-serifKr font-bold text-lg text-hanok-ink mb-4";

/** hideHeadline: 위에 이미 같은 한 줄 결론을 보여 줄 때 분석 카드 안의 같은 문장을 빼요. */
export default function ManseReport({ report, hideHeadline = false, flush = false, parts = "all", finale, previewBlur = false, onRetry }: { /** 프리미엄 책의 비정상(간단 풀이) 장을 무료로 다시 받는 동작. 없으면 다시 받기 버튼을 숨겨요 */ onRetry?: (pageNos: number[]) => Promise<{ ok: boolean; msg?: string }>; report: PremiumReportView; hideHeadline?: boolean; flush?: boolean; /** 프리미엄 책 마지막 쪽 끝에 붙일 마무리 */ finale?: ReactNode; /** 프리미엄 미리 보기 화면에서만 true */ previewBlur?: boolean; /** "base": 주제 분석 없이 사주 원국·오행·신강신약·운의 흐름만 */ parts?: "all" | "base" }) {
  const max = Math.max(1, ...report.elements.map((e) => e.count));
  // 프리미엄: 10페이지 상세 리포트
  // 궁합이면 10페이지 책도 두 사람 기준 궁합 리포트로 나와요. (요약 카드는 책 1쪽에 들어 있어요)
  if (report.level === "full" && report.book.length > 0) return <PremiumBook report={report} flush={flush} finale={finale} previewBlur={previewBlur} onRetry={onRetry} />;

  return (
    <div data-testid="manse-report" data-no-click-fx="" className="space-y-6">
      {parts === "all" && report.compat && <CompatCard compat={report.compat} />}
      {parts === "all" && report.concern && <ConcernCard concern={report.concern} />}
      {parts === "all" && <section aria-labelledby="topic-h" data-testid="topic-card" className="rounded-3xl bg-gradient-to-br from-violet-50 via-white to-hanok-cream border border-violet-100 p-5 sm:p-6 shadow-[0_8px_30px_rgba(120,100,220,0.10)]">
        <h2 id="topic-h" className="font-serifKr font-bold text-lg text-hanok-ink">
          <span aria-hidden="true">{report.topic.emoji}</span> {report.topic.label} 분석
        </h2>
        {!hideHeadline && (
          <p data-testid="topic-headline" className="mt-2 font-serifKr font-bold text-[15px] leading-snug text-slate-800">
            {report.topic.headline}
          </p>
        )}
        <ul className="mt-4 space-y-3">
          {report.topic.points.map((pt) => (
            <li key={pt.title} data-testid="topic-point" className="rounded-2xl bg-white/80 border border-violet-100 px-4 py-3">
              <div className="text-xs font-bold text-violet-600">{pt.title}</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{pt.body}</p>
            </li>
          ))}
        </ul>
        {report.topic.reality && <RealityLight rc={report.topic.reality} />}
        {report.topic.timing.length > 0 && (
          <div data-testid="topic-timing" className="mt-4">
            <div className="text-xs font-bold text-hanok-brown mb-2">올해와 지금의 흐름</div>
            <ul className="space-y-2">
              {report.topic.timing.map((t) => (
                <li key={t.title} className="rounded-2xl bg-hanok-sand border border-hanok-line px-4 py-3">
                  <div className="text-xs font-bold text-hanok-ink">{t.title}</div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{t.body}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
        {report.level === "basic" && (
          <p className="mt-4 text-[11px] text-slate-500">올해·대운 흐름과 더 깊은 분석은 프리미엄 리포트에서 볼 수 있어.</p>
        )}
      </section>}

      <section aria-labelledby="pillars-h" className={CARD}>
        <h2 id="pillars-h" className={H2}>
          사주 원국
        </h2>
        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {/* 한국식 만세력 순서(시·일·월·연): 위쪽 "나의 사주 네 기둥"과 같아 */}
          {[...report.pillars].sort((x, y) => ["hour", "day", "month", "year"].indexOf(x.key) - ["hour", "day", "month", "year"].indexOf(y.key)).map((p) => {
            const [stem, branch] = p.full ? Array.from(p.full) : [null, null];
            return (
              <div key={p.key} data-testid="pillar-card" className="rounded-2xl border border-hanok-line bg-hanok-sand/60 py-3 text-center">
                <div className="text-[11px] sm:text-xs font-bold text-hanok-brown">{p.label}</div>
                {p.full ? (
                  <>
                    <div className="mt-1.5 space-y-1 px-0.5" aria-label={`${p.label} ${p.full}`}>
                      <ElementTile ch={stem} el={elementOfChar(stem, false)} reading={p.reading?.[0] ?? ""} sizeClass="text-[24px] sm:text-[34px]" compact />
                      <ElementTile ch={branch} el={elementOfChar(branch, true)} reading={p.reading?.[1] ?? ""} sizeClass="text-[24px] sm:text-[34px]" compact />
                    </div>
                    <div className="mt-1.5 text-[10px] sm:text-[11px] text-slate-500 leading-tight">
                      <div>{p.tenGodStem}</div>
                      <div>{p.tenGodBranch}</div>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-slate-400 mt-3 mb-2">시간 미상</div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="elements-h" className={CARD}>
        <h2 id="elements-h" className={H2}>
          오행 분포
        </h2>
        {/* 한 줄 비율 막대 + 이름·개수 범례. 0개인 기운은 흐리게 보여. */}
        <div role="img" aria-label={report.elements.map((e) => `${elName(e.name)} ${e.count}`).join(", ")} data-testid="element-stack" className="flex h-4 gap-0.5 overflow-hidden rounded-full">
          {report.elements.filter((e) => e.count > 0).map((e) => (
            <span key={e.name} className={`${ELEMENT_STYLE[e.kind].bar} first:rounded-l-full last:rounded-r-full`} style={{ flexGrow: e.count, flexBasis: 0 }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] text-slate-700">
          {report.elements.map((e) => (
            <li key={e.name} data-testid="element-row" className={`inline-flex items-center gap-1.5 ${e.count === 0 ? "opacity-40" : ""}`}>
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${ELEMENT_STYLE[e.kind].bar}`} />
              {elName(e.name)} <b className="tabular-nums">{e.count}</b>
            </li>
          ))}
        </ul>
        {(() => {
          const tops = report.elements.filter((e) => e.count === max && max > 0);
          return tops.length > 0 && tops.length < report.elements.length ? (
            <p data-testid="element-top" className="mt-2.5 text-[13px] font-bold text-slate-800">
              {tops.map((e) => elName(e.name)).join("과 ")}의 기운이 {tops.length >= 2 ? "똑같이 " : ""}가장 많아
            </p>
          ) : null;
        })()}
      </section>

      <section aria-labelledby="strength-h" className="rounded-3xl bg-gradient-to-br from-hanok-sand to-white border border-hanok-line p-5 sm:p-6">
        <h2 id="strength-h" className={H2}>
          신강 · 신약
        </h2>
        <div data-testid="strength-box">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-hanok-sand0 text-white font-bold text-sm px-4 py-1.5">{report.strength.grade}</span>
          </div>
          {report.level === "full" && (
          <dl className="mt-4 grid grid-cols-[4.5rem_1fr] gap-y-2 text-sm">
            <dt className="font-bold text-hanok-brown">격국</dt>
            <dd data-testid="geukguk" className="text-slate-700">
              {report.geukguk}
            </dd>
            <dt className="font-bold text-hanok-brown">용신</dt>
            <dd data-testid="yongsin" className="text-slate-700">
              {report.yongsin.length ? report.yongsin.join(" · ") : "-"}
            </dd>
            {report.gilsin.length > 0 && (
              <>
                <dt className="font-bold text-hanok-brown">길신</dt>
                <dd className="text-slate-700">{report.gilsin.join(", ")}</dd>
              </>
            )}
            {report.hyungsin.length > 0 && (
              <>
                <dt className="font-bold text-hanok-brown">주의 신살</dt>
                <dd className="text-slate-700">{report.hyungsin.join(", ")}</dd>
              </>
            )}
          </dl>
          )}
          {report.summary && <p className="mt-4 text-sm leading-relaxed text-slate-700 whitespace-pre-line">{report.summary}</p>}
          {report.level === "basic" && (
            <p data-testid="basic-upsell" className="mt-4 text-[11px] text-slate-500">
              격국·용신·대운 흐름은 프리미엄 리포트에서 볼 수 있어.
            </p>
          )}
          {report.hourUnknown && (
            <p data-testid="hour-unknown-note" className="mt-3 text-[11px] leading-relaxed text-amber-700">
              태어난 시간을 몰라 정오(12시)를 기준으로 계산했어. 신강·신약{report.level === "full" ? ", 격국, 용신" : ""}은 태어난 시간에 따라 달라질 수 있어.
            </p>
          )}
        </div>
      </section>

      {(report.daeun || report.seyun) && (
        <section aria-labelledby="flow-h" className={CARD}>
          <h2 id="flow-h" className={H2}>
            운의 흐름
          </h2>
          {report.seyun && (
            <p data-testid="seyun" className="mb-4 rounded-2xl bg-hanok-sand border border-hanok-line px-4 py-3 text-sm text-slate-700">
              <span className="font-bold text-hanok-ink">{report.seyun.year}년</span> 세운 {report.seyun.ganzhi}
              <span className="text-slate-500"> ({report.seyun.tenGodStem} · {report.seyun.tenGodBranch})</span>
            </p>
          )}
          {report.daeun && (
            <>
              <p className="mb-2 text-xs text-slate-500">
                대운 {report.daeun.direction} · {report.daeun.startAge}세 시작
              </p>
              <ol className="grid grid-cols-5 gap-2">
                {report.daeun.list.map((d) => (
                  <li
                    key={d.age}
                    data-testid="daeun-item"
                    aria-current={d.current ? "true" : undefined}
                    className={`rounded-xl border py-2 text-center ${d.current ? "bg-hanok-sand0 border-hanok-brown text-white" : "bg-white border-hanok-line text-slate-700"}`}
                  >
                    <div className="font-serifKr font-bold text-base">{d.ganzhi}</div>
                    <div className={`text-[11px] ${d.current ? "text-white/80" : "text-slate-400"}`}>{d.age}세~</div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      )}
    </div>
  );
}
