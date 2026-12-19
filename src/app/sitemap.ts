import type { MetadataRoute } from "next";
import { ZODIACS } from "@/lib/zodiac";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://doyusaju.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/premium", "/zodiac", ...ZODIACS.map((z) => `/zodiac/${z.slug}`), "/terms", "/refund", "/privacy"];
  return paths.map((p) => ({ url: `${SITE_URL}${p}` }));
}
