import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";
import { toAbsoluteCanonicalUrl } from "./metadata";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface FaqSchemaItem {
  question: string;
  answer: string;
}

/**
 * Safely serializes JSON-LD for inline `<script type="application/ld+json">` tags,
 * escaping HTML-significant characters to prevent script breakouts.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function buildBreadcrumbListSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteCanonicalUrl(item.path),
    })),
  };
}

export function buildWebPageSchema(options: {
  name: string;
  description: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: options.name,
    description: options.description,
    url: toAbsoluteCanonicalUrl(options.path),
    isPartOf: {
      "@type": "WebSite",
      name: BRAND.fullName,
      url: SITE_URL,
    },
  };
}

export function buildCourseSchema(options: {
  name: string;
  description: string;
  path: string;
  credentialAwarded: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: options.name,
    description: options.description,
    url: toAbsoluteCanonicalUrl(options.path),
    provider: {
      "@type": "Organization",
      name: BRAND.fullName,
      url: SITE_URL,
    },
    educationalCredentialAwarded: options.credentialAwarded,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
    },
  };
}

export function buildLearningResourceSchema(options: {
  name: string;
  description: string;
  path: string;
  learningResourceType: string;
  educationalLevel?: string;
  about?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: options.name,
    description: options.description,
    url: toAbsoluteCanonicalUrl(options.path),
    learningResourceType: options.learningResourceType,
    ...(options.educationalLevel ? { educationalLevel: options.educationalLevel } : {}),
    ...(options.about && options.about.length > 0 ? { about: options.about } : {}),
    isAccessibleForFree: true,
    provider: {
      "@type": "Organization",
      name: BRAND.fullName,
      url: SITE_URL,
    },
  };
}

export function buildArticleSchema(options: {
  headline: string;
  description: string;
  path: string;
  articleSection: string;
  imagePath?: string;
}) {
  const imageUrl = toAbsoluteCanonicalUrl(
    options.imagePath ?? "/images/illustrations/prepford-study-guide-overview.png"
  );
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: options.headline,
    description: options.description,
    image: imageUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": toAbsoluteCanonicalUrl(options.path),
    },
    articleSection: options.articleSection,
    author: {
      "@type": "Organization",
      name: BRAND.fullName,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: BRAND.fullName,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/prepford-logo.png`,
        width: BRAND.logo.width,
        height: BRAND.logo.height,
      },
    },
  };
}

export function buildFaqPageSchema(items: FaqSchemaItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
