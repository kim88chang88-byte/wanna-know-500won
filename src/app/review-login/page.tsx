import { notFound } from "next/navigation";
import ReviewLogin from "@/components/auth/ReviewLogin";
import { reviewConfig } from "@/lib/auth/reviewLogin";

export const metadata = { title: "심사용 로그인", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Page() {
  if (!reviewConfig()) notFound();
  return (
    <main className="max-w-sm mx-auto px-4 py-10 space-y-5">
      <h1 className="font-serifKr font-black text-2xl text-hanok-brown">심사용 로그인</h1>
      <p className="text-sm text-hanok-text">결제 심사 담당자를 위한 로그인이에요. 일반 회원은 이용하지 않아요.</p>
      <ReviewLogin />
    </main>
  );
}
