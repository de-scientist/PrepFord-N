import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/siteLinks";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/nclex-rn",
          "/nclex-pn",
          "/study-guide",
          "/features",
          "/educators",
          "/editorial-policy",
          "/explore",
          "/llms.txt",
          "/pages/subscriptions",
          "/pages/about-us",
          "/pages/faqs",
          "/pages/blogs",
          "/pages/reviews",
          "/pages/contact-us",
          "/pages/privacy-policy",
          "/pages/terms-of-service",
        ],
        disallow: [
          "/dashboards/",
          "/auth/",
          "/api/",
          "/web/",
          "/admin",
          "/pages/entrance",
          "/pages/actions",
          "/pages/create",
          "/pages/seek",
          "/pages/heed/",
          "/pages/exams/",
          "/pages/shop",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
