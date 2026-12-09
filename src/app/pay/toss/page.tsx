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
    </main>
  );
}
