import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config/siteLinks";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";

interface SitemapEntrySpec {
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}

const STATIC_PUBLIC_ROUTES: SitemapEntrySpec[] = [
  { path: "/", changeFrequency: "weekly", priority: 1.0 },
  { path: "/nclex-rn", changeFrequency: "weekly", priority: 0.95 },
  { path: "/nclex-pn", changeFrequency: "weekly", priority: 0.95 },
  { path: "/study-guide", changeFrequency: "weekly", priority: 0.9 },
  { path: "/features", changeFrequency: "monthly", priority: 0.8 },
  { path: "/educators", changeFrequency: "monthly", priority: 0.75 },
  { path: "/editorial-policy", changeFrequency: "monthly", priority: 0.7 },
  { path: "/pages/subscriptions", changeFrequency: "monthly", priority: 0.8 },
  { path: "/pages/faqs", changeFrequency: "monthly", priority: 0.75 },
  { path: "/pages/about-us", changeFrequency: "monthly", priority: 0.7 },
  { path: "/pages/blogs", changeFrequency: "weekly", priority: 0.7 },
  { path: "/pages/reviews", changeFrequency: "monthly", priority: 0.65 },
  { path: "/explore", changeFrequency: "monthly", priority: 0.6 },
  { path: "/pages/contact-us", changeFrequency: "yearly", priority: 0.5 },
  { path: "/pages/privacy-policy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/pages/terms-of-service", changeFrequency: "yearly", priority: 0.3 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-11");

  const categoryRoutes: SitemapEntrySpec[] = STUDY_GUIDE_CATEGORIES.map((category) => ({
    path: `/study-guide/${category.slug}`,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const subjectRoutes: SitemapEntrySpec[] = STUDY_GUIDE_CATEGORIES.flatMap((category) =>
    category.subjects.map((subject) => ({
      path: `/study-guide/${category.slug}/${subject.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }))
  );

  const allRoutes = [...STATIC_PUBLIC_ROUTES, ...categoryRoutes, ...subjectRoutes];

  return allRoutes.map((route) => ({
    url: `${SITE_URL}${route.path === "/" ? "" : route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
