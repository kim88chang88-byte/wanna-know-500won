import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ChatHome from "@/components/chat/ChatHome";
import { SESSION_COOKIE } from "@/lib/auth/session";
import { chatLoginRedirect } from "@/lib/chatGate";
import { SERVICE_NAME } from "@/lib/siteInfo";

export const metadata = {
  title: `도유 상담실 · ${SERVICE_NAME}`,
  description: "방금 본 풀이를 도리에게 이어서 물어봐",
  robots: { index: false, follow: false },
};

export default async function ChatPage() {
  // 로그인하지 않았으면 화면을 그리기 전에 홈의 로그인 창으로 보내요.
  const to = chatLoginRedirect((await cookies()).get(SESSION_COOKIE)?.value, process.env.AUTH_SECRET);
  if (to) redirect(to);
  return <ChatHome />;
}
