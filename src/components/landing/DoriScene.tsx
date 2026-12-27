import type { ReactNode } from "react";
import DoriStarMotion from "./DoriStarMotion";
/**
 * 오늘의 도리 한마디 장면: 첫 화면 영상과 같은 한옥 장면 위에, 크림색 카드로 한마디와 작은 실천이 보여요.
 * (첫 화면·결과 화면과 같은 짙은 갈색·크림·호박색 톤)
 */
export default function DoriScene({ line, tip, statement, action }: { line: string; tip: string; /** 있으면 한마디·실천 대신 점수·오행·행동 문장으로 보여 줘요 */ statement?: { intro: string; element: { label: string; color: string } | null; rest: string; action: string }; /** 카드 맨 아래에 붙는 버튼 (예: 도리에게 더 물어보기) */ action?: ReactNode }) {
  // "오늘의 작은 실천: 내 속도대로…" → "오늘의 작은 실천:" 다음에서 줄을 바꿔요
  const cleanTip = tip.replace(/^(?:❄️|🫧)\s*/u, "");
  const m = /^([^:：]{1,20}[:：])\s*(.+)$/s.exec(cleanTip);
  const tipHead = m ? m[1] : cleanTip;
  const tipRest = m ? m[2] : "";
  return (
    <div data-testid="dori-scene" role="img" aria-label={`도리가 말해: ${line} ${tip}`} className="overflow-hidden rounded-[24px] bg-[#3a2412]">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <DoriStarMotion />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#3a2412] to-transparent" />
      </div>
      <div className="relative -mt-4 flex flex-col gap-2.5 px-3 pb-3">
        <div className="rounded-[22px] border border-[#f3d9a4]/80 bg-[#fff8ea] px-4 py-3.5 shadow-[0_8px_26px_rgba(0,0,0,0.35)]">
          {statement ? (
            <div data-testid="dori-scene-statement" className="text-left text-[16px] font-bold leading-relaxed text-[#3a2412] [word-break:keep-all]">
              <p data-testid="dori-scene-line">
                {statement.intro} {statement.element && <span style={{ color: statement.element.color }}>{statement.element.label}</span>}
                {statement.rest}
              </p>
              <p data-testid="dori-scene-tip" className="mt-2.5 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 py-2.5 text-[13.5px] font-semibold leading-relaxed text-[#7a4a14]">
                {statement.action}
              </p>
            </div>
          ) : (
            <>
            <p data-testid="dori-scene-line" className="text-left text-[16px] font-bold leading-relaxed text-[#3a2412] [word-break:keep-all]">
              “{line}”
            </p>
            <p data-testid="dori-scene-tip" className="mt-2.5 rounded-2xl border border-[#f0d6a0] bg-[#fdefd0] px-3.5 py-2.5 text-left text-[13.5px] font-semibold leading-relaxed text-[#7a4a14] [word-break:keep-all]">
              {tipHead}
              {tipRest && (
                <>
                  <br />
                  {tipRest}
                </>
              )}
            </p>
            </>
          )}
        </div>
        {action}
      </div>
    </div>
  );
}
