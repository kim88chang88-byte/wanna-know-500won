import type { CompatPerson, CompatView, ElementKind } from "@/lib/premium/types";

const BAR: Record<ElementKind, string> = {
  wood: "bg-emerald-400",
  fire: "bg-rose-400",
  earth: "bg-amber-400",
  metal: "bg-slate-400",
  water: "bg-blue-400",
  unknown: "bg-hanok-brown",
};

function PersonBox({ p }: { p: CompatPerson }) {
  const max = Math.max(1, ...p.elements.map((e) => e.count));
  return (
    <div className="flex-1 min-w-0 rounded-2xl bg-white/85 border border-hanok-line px-3 py-3 text-center">
      <div className="text-[11px] font-bold text-hanok-brown">{p.label}</div>
      <div className="mt-1 font-cute text-2xl leading-none text-hanok-ink">{p.dayPillar ?? "?"}</div>
      <div className="text-[11px] text-hanok-muted mt-1">{p.dayReading ? `${p.dayReading} 일주` : "일주"}</div>
      <div className="mt-2.5 space-y-1" aria-label={`${p.label}의 오행`}>
        {p.elements.map((e) => (
          <div key={e.name} className="flex items-center gap-1.5 text-[10px] text-hanok-muted">
            <span className="w-3 shrink-0">{e.name}</span>
            <span className="h-1.5 flex-1 rounded-full bg-hanok-sand overflow-hidden">
              <span className={`block h-full rounded-full ${BAR[e.kind]}`} style={{ width: `${(e.count / max) * 100}%` }} />
            </span>
            <span className="w-3 shrink-0 text-right">{e.count}</span>
          </div>
        ))}
      </div>
      {p.hourUnknown && <div className="mt-2 text-[10px] text-hanok-muted">태어난 시간을 몰라 시주는 뺐어</div>}
    </div>
  );
}

/** 두 사람의 궁합 결과. 궁합 리포트에서만 나와요. */
export default function CompatCard({ compat }: { compat: CompatView }) {
  return (
    <section
      aria-labelledby="compat-h"
      data-testid="compat-card"
      className="rounded-3xl bg-gradient-to-br from-hanok-sand via-[#fffdf6] to-hanok-cream border border-hanok-line p-5 sm:p-6 shadow-[0_2px_8px_rgba(120,80,20,0.08)]"
    >
      <h2 id="compat-h" className="font-cute font-normal text-xl text-hanok-ink">
        <span aria-hidden="true">💞</span> 우리 둘의 궁합
      </h2>

      <div className="mt-3 flex items-stretch gap-2">
        <PersonBox p={compat.me} />
        <div className="flex items-center text-xl text-hanok-amber" aria-hidden="true">
          ♡
        </div>
        <PersonBox p={compat.partner} />
      </div>

      <div className="mt-4 text-center">
        <div data-testid="compat-score" className="inline-flex items-baseline gap-1 rounded-full bg-white border border-hanok-line px-4 py-1.5">
          <span className="text-[11px] font-bold text-hanok-brown">도리 궁합 지수</span>
          <span className="font-cute text-2xl text-hanok-brown">{compat.score}</span>
          <span className="text-[11px] text-hanok-muted">/ 100</span>
        </div>
        <p data-testid="compat-headline" className="mt-2 font-cute font-normal text-base leading-snug text-hanok-ink">
          {compat.headline}
        </p>
      </div>

      <ul className="mt-4 space-y-2.5">
        {compat.points.map((pt) => (
          <li
            key={pt.title}
            data-testid="compat-point"
            className={`rounded-2xl px-4 py-3 border ${pt.tone === "good" ? "bg-[#fffdf6] border-hanok-line" : "bg-hanok-sand border-hanok-line"}`}
          >
            <div className={`text-xs font-bold ${pt.tone === "good" ? "text-hanok-brown" : "text-hanok-muted"}`}>
              {pt.tone === "good" ? "💗 잘 맞는 점" : "🌱 맞춰 가면 좋은 점"} · {pt.title}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-hanok-text">{pt.body}</p>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm leading-relaxed text-hanok-text text-center">{compat.closing}</p>
      <p className="mt-3 text-[11px] text-hanok-muted text-center">
        * 궁합 지수는 재미로 보는 참고 점수예요. 두 사람의 관계를 정하지 않아요.
      </p>
    </section>
  );
}
