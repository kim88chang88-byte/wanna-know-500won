import { notFound } from "next/navigation";
import { Suspense } from "react";
import TossResult from "@/components/pay/TossResult";
import { tossConfig } from "@/lib/tossPay";

export const metadata = { title: "결제 확인", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  if (!tossConfig()) notFound();
  return (
    <main className="max-w-md mx-auto px-4 py-10 space-y-5">
      <h1 className="font-serifKr font-black text-2xl text-hanok-brown">결제 확인</h1>
      <Suspense fallback={null}><TossResult mode="success" /></Suspense>
    </main>
  );
}
