import type { Metadata } from "next";
import TopicPage from "@/components/TopicPage";
import { SERVICE_NAME } from "@/lib/siteInfo";
import { topicBySlug } from "@/lib/topics";

const topic = topicBySlug("love")!;

export const metadata: Metadata = {
  title: `${topic.title} · ${SERVICE_NAME}`,
  description: topic.description,
  alternates: { canonical: "/love" },
  openGraph: { title: `${topic.title} · ${SERVICE_NAME}`, description: topic.description, type: "article", locale: "ko_KR", url: "/love" },
};

export default function Page() {
  return <TopicPage topic={topic} />;
}
