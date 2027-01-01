import type { Metadata } from "next";
import PreviewLanding from "@/components/landing/PreviewLanding";
import { parsePreviewTopic, PREVIEW_TOPIC_INFO, zodiacFromUtm } from "@/lib/previewLanding";
import { SERVICE_NAME } from "@/lib/siteInfo";

export const metadata: Metadata = {
  title: `내 운세 미리보기 · ${SERVICE_NAME}`,
  description: "생일만 넣으면 오늘의 도리 한마디를 바로 볼 수 있어요. 가입 없이 무료.",
  // 광고·스토리 링크 전용 화면이라 검색에는 올리지 않아요. (같은 내용은 홈과 주제 페이지가 맡아요)
  robots: { index: false, follow: true },
};

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ topic?: string | string[]; utm_source?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.topic) ? sp.topic[0] : sp.topic;
  const topic = parsePreviewTopic(raw);
  const utm = Array.isArray(sp.utm_source) ? sp.utm_source[0] : sp.utm_source;
  return <PreviewLanding topic={PREVIEW_TOPIC_INFO[topic].key} zodiac={zodiacFromUtm(utm)?.slug ?? null} />;
}
