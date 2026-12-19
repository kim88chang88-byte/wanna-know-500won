import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://doyusaju.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/wallet", "/vault", "/pay", "/review-login", "/chat"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
