import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/siteLinks";

const PUBLIC_ROUTES: { path: string; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]; priority: number }[] = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/nclex-rn", changeFrequency: "weekly", priority: 0.95 },
  { path: "/nclex-pn", changeFrequency: "weekly", priority: 0.95 },
  { path: "/study-guide", changeFrequency: "weekly", priority: 0.85 },
  { path: "/pages/subscriptions", changeFrequency: "monthly", priority: 0.8 },
  { path: "/pages/faqs", changeFrequency: "monthly", priority: 0.75 },
  { path: "/pages/about-us", changeFrequency: "monthly", priority: 0.7 },
  { path: "/pages/blogs", changeFrequency: "weekly", priority: 0.7 },
  { path: "/pages/reviews", changeFrequency: "monthly", priority: 0.65 },
  { path: "/pages/contact-us", changeFrequency: "yearly", priority: 0.5 },
  { path: "/pages/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/pages/terms-of-service", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-02");
  return PUBLIC_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path === "/" ? "" : route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
