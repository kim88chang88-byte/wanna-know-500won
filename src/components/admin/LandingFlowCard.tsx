import { LANDING_STEPS, type LandingFlow } from "@/lib/admin/landingFlow";

const SHOWN_DAYS = 14;
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const share = (n: number, base: number) => (base > 0 ? `${Math.round((n / base) * 100)}%` : "-");

/** 관리자 요약: 홍보 링크로 도착한 사람이 결제까지 어디서 빠지는지 날짜별로 보여 줘요. */
export default function LandingFlowCard({ flow, days }: { flow: LandingFlow | null; days: number }) {
  const cell = "py-1 pl-1.5 text-right";
  return (
    <section className="rounded-2xl bg-white border border-hanok-line p-3 sm:p-5 shadow-[0_4px_20px_rgba(120,80,20,0.08)]" data-testid="landing-flow">
      <h2 className="font-serifKr font-bold text-base text-hanok-ink">
        랜딩 흐름표 <span className="text-[11px] font-normal text-gray-400">(최근 {days}일 · 사람 수 · 관리자 제외)</span>
      </h2>
      {!flow ? (
        <p className="mt-2 text-xs text-gray-500">흐름표를 불러오지 못했어.</p>
      ) : flow.rows.length === 0 ? (
        <p className="mt-2 text-xs text-gray-400">아직 기록이 없어.</p>
      ) : (
        <div className="mt-2 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-[11px] tabular-nums">
            <thead>
              <tr className="text-gray-400">
                <th className="py-1 pr-1 text-left font-normal">날짜</th>
                {LANDING_STEPS.map((s) => (
                  <th key={s.key} className={`${cell} font-normal`}>{s.label}</th>
                ))}
                <th className={`${cell} font-normal`} title="랜딩에 도착한 사람 기준이 아니라, 그날 전체 결제 완료 건수예요">결제(그날 전체)</th>
                <th className={`${cell} font-normal`}>결제금액</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-hanok-line font-bold text-gray-800">
                <td className="py-1 pr-1">합계</td>
                {flow.total.steps.map((n, i) => (
                  <td key={LANDING_STEPS[i].key} className={cell}>{n}</td>
                ))}
                <td className={cell}>{flow.total.paid}건</td>
                <td className={cell}>{won(flow.total.paidAmount)}</td>
              </tr>
              <tr className="text-gray-400">
                <td className="py-1 pr-1">도착 대비</td>
                {flow.total.steps.map((n, i) => (
                  <td key={LANDING_STEPS[i].key} className={cell}>{share(n, flow.total.steps[0])}</td>
                ))}
                <td className={cell}>-</td>
                <td className={cell}>-</td>
              </tr>
              {flow.rows.slice(0, SHOWN_DAYS).map((r) => (
                <tr key={r.day} className="border-t border-hanok-line text-gray-700">
                  <td className="py-1 pr-1 text-gray-400">{r.day.slice(5)}</td>
                  {r.steps.map((n, i) => (
                    <td key={LANDING_STEPS[i].key} className={cell}>{n}</td>
                  ))}
                  <td className={cell}>{r.paid}건</td>
                  <td className={cell}>{won(r.paidAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 text-[11px] text-gray-400">
        도착~결제창은 그날 랜딩(/preview)에 도착한 사람만 세고, 결제·결제금액은 랜딩 도착자와 상관없이 그날 전체 결제 완료 기준이야(취소·환불과 테스트 결제는 뺐어). 합계는 기간 전체야. 앱 안 브라우저에서 바깥 브라우저로 옮기면 로그인부터는 안 잡힐 수 있어. 날짜별 표는 최근 {SHOWN_DAYS}일까지 보여.
      </p>
      {flow && (flow.excluded.canceled.count > 0 || flow.excluded.test.count > 0) && (
        <p className="mt-1 text-[11px] text-gray-400" data-testid="landing-flow-excluded">
          합계에서 뺀 결제: 취소·환불 {flow.excluded.canceled.count}건({won(flow.excluded.canceled.amount)}), 테스트 결제 {flow.excluded.test.count}건({won(flow.excluded.test.amount)}).
        </p>
      )}
    </section>
  );
}
