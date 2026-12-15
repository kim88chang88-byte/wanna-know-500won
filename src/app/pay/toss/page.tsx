import { notFound } from "next/navigation";
import TossCheckout from "@/components/pay/TossCheckout";
import { tossConfig } from "@/lib/tossPay";

export const metadata = { title: "조약돌 충전(결제 테스트)", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  if (!tossConfig()) notFound();
  return (
    <main className="max-w-md mx-auto px-4 py-10 space-y-5">
      <h1 className="font-serifKr font-black text-2xl text-hanok-brown">조약돌 충전(결제 테스트)</h1>
      <TossCheckout />
      <section className="rounded-2xl border border-hanok-line bg-white px-4 py-3 text-sm leading-relaxed text-hanok-text space-y-1.5">
        <h2 className="font-bold text-hanok-brown">상품 안내</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>상품 내용: 사주 풀이와 도유 상담실에서 쓰는 조약돌(진주 1개 = 조약돌 6개)이에요. 현금으로 바꿀 수 없어요.</li>
          <li>제공 시기: 결제가 끝나면 조약돌이 바로 지급돼요.</li>
          <li>이용 기간: 구매일로부터 1년이에요. 1년이 지나면 남은 조약돌은 사라져요.</li>
          <li>환불: 사용하지 않은 조약돌은 구매 후 7일 이내에 환불을 요청할 수 있어요. 결제하신 수단으로만 환불해요.</li>
        </ul>
        <p className="text-xs text-hanok-muted">
          자세한 내용은 <a className="underline" href="/refund">환불 안내</a>와 <a className="underline" href="/terms">이용약관</a>에서 볼 수 있어요.
        </p>
      </section>
    </main>
  );
}
