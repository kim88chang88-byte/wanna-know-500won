import type { Metadata } from "next";
import { ContactList, H2, LegalPage } from "@/components/legal/Legal";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { TRIAL_NOTICE, TRIAL_PERIOD } from "@/lib/trialNotice";

export const metadata: Metadata = {
  title: `환불 안내 · ${SERVICE_NAME}`,
  description: `${SERVICE_NAME} 환불 안내`,
};

/* 이 문서는 초안이며 법률 검토를 받은 것이 아닙니다. 결제 기능을 열기 전에 검토해 주세요. */

export default function RefundPage() {
  return (
    <LegalPage title="환불 안내">
      {TRIAL_PERIOD && (
        <p data-testid="trial-notice" className="mt-4 rounded-xl border border-hanok-warn-line bg-hanok-warn-bg px-4 py-3 text-sm font-bold text-hanok-warn">
          {TRIAL_NOTICE}
        </p>
      )}
      <p className="mt-4">
        조약돌은 신용·체크카드와 간편결제(카카오페이·토스페이·네이버페이 등, 토스페이먼츠)로 구매할 수 있다. 구매한 조약돌은 결제가 끝나는 즉시 내 지갑에 들어온다.{TRIAL_PERIOD && " 일부 기간에는 실제 결제 없이 조약돌을 받아 보는 구매 체험도 함께 운영한다."}
      </p>
      <p className="mt-3 rounded-xl border border-hanok-line bg-hanok-sand px-4 py-3 font-semibold text-hanok-ink">
        사용하지 않은 조약돌은 구매 후 7일 이내에 환불을 요청할 수 있다.
      </p>

      <H2>상품 및 가격</H2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-hanok-line text-hanok-muted">
              <th className="py-1.5 pr-3 font-semibold">상품</th>
              <th className="py-1.5 pr-3 font-semibold">가격</th>
              <th className="py-1.5 font-semibold">받는 것</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["조약돌 1개", "500원", "일반 풀이 1회 또는 상담실 질문 5번"],
              ["조약돌 2개", "1,000원", "일반 풀이 2회 · 궁합 1회"],
              ["진주 1개 + 보너스 조약돌 1개", "3,000원", "조약돌 7개 분량"],
              ["진주 3개 + 보너스 조약돌 4개", "9,000원", "조약돌 22개 분량 (프리미엄 종합 사주 1회 가능)"],
            ].map(([name, price, use]) => (
              <tr key={name} className="border-b border-hanok-line/60">
                <td className="py-1.5 pr-3 font-semibold text-hanok-ink">{name}</td>
                <td className="py-1.5 pr-3 whitespace-nowrap">{price}</td>
                <td className="py-1.5">{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2>서비스 제공 시기·기간</H2>
      <ul className="list-disc pl-5 space-y-1">
        <li>결제가 끝나면 조약돌이 즉시 지급된다.</li>
        <li>구매한 조약돌은 구매일로부터 1년 동안 쓸 수 있다. (이용약관 제9조)</li>
        <li>풀이 결과는 조약돌을 쓰는 즉시 화면에 제공한다.</li>
      </ul>

      <H2>1. 환불하는 경우</H2>
      <ul className="list-disc pl-5 space-y-1">
        <li>결제했지만 결과(뽑기 풀이 또는 프리미엄 사주서)가 제공되지 않았거나, 시스템 오류로 정상적으로 열람할 수 없는 경우</li>
        <li>같은 건이 중복으로 결제된 경우</li>
        <li>제공된 내용이 안내한 상품 내용(예: 20챕터, 약 100쪽 분량의 리포트)과 현저히 다른 경우</li>
        <li>결제 후 결과를 열어보기 전에 취소를 요청한 경우</li>
      </ul>

      <H2>2. 환불이 어려운 경우</H2>
      <p>
        결과를 열람하기 시작하면 디지털 콘텐츠의 제공이 시작된 것이라, 단순 변심으로 인한 환불은 어려울 수 있어(전자상거래법상
        디지털 콘텐츠 청약철회 제한). 이 내용은 결제 전에 결제 화면에서 다시 안내한다. 풀이 내용이 기대와 다르다는 이유만으로는
        환불되지 않지만, 위 1번에 해당하면 열람 후에도 환불한다.
      </p>

      <H2>3. 환불 요청 방법</H2>
      <p>아래 이메일로 결제 일시, 결제 수단, 결제 금액과 사유를 보내야 한다. 운영자는 이 화면 맨 아래에 적힌 사업자(상호)이다.</p>
      <ContactList />

      <H2>4. 처리 기간</H2>
      <ul className="list-disc pl-5 space-y-1">
        <li>접수 후 영업일 기준 3일 이내에 환불 가능 여부를 안내한다.</li>
        <li>환불이 결정되면 결제했던 수단으로 환불하며, 카드사·결제대행사 사정에 따라 실제 반영까지 며칠 더 걸릴 수 있다.</li>
      </ul>

      <H2>5. 무료 뽑기와 조약돌·진주</H2>
      <ul className="list-disc pl-5 space-y-1">
        <li>무료로 제공되는 뽑기와, 무료로 받은 조약돌·보너스 조약돌은 환불 대상이 아니다.</li>
        <li>구매한 조약돌은 사용하지 않은 것에 한해 구매 후 7일 이내에 환불을 요청할 수 있다. 이미 사용한 조약돌과 보너스 조약돌은 제외한다.</li>
        <li>프리미엄 종합 사주는 조약돌 19개(진주 3개와 조약돌 1개)로 열며, 열람하기 전에 충전한 조약돌은 구매 후 7일 이내에 환불을 요청할 수 있다.</li>
        <li>예) 조약돌 2개(1,000원)를 사고 하나도 쓰지 않았다면 구매 후 7일 이내에 1,000원을 환불한다. 조약돌 1개(500원)를 이미 썼다면 쓰지 않은 1개 값(500원)만 환불한다.</li>
        <li>보너스로 더 얹어 준 조약돌은 환불 금액에 넣지 않는다.</li>
        <li>환불은 결제한 수단(카드 취소 등)으로만 진행되며, 다른 수단이나 다른 사람의 계좌로는 환불하지 않는다.</li>
      </ul>

      <H2>6. 분쟁 해결</H2>
      <p>
        환불이나 결제와 관련해 운영자와 해결되지 않는 문제가 있으면 한국소비자원(국번 없이 1372)이나 전자문서·전자거래분쟁조정위원회에
        상담이나 조정을 신청할 수 있다.
      </p>
    </LegalPage>
  );
}
