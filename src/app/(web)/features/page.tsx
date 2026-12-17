import type { Metadata } from "next";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { FeaturesPageClient } from "./page-client";

const FEATURES_DESCRIPTION =
  "Explore PrepFord NCLEX features: unfolding EHR case studies, step-by-step pathophysiologic rationales, adaptive CAT assessments, and 7-domain study notes.";

export const metadata: Metadata = buildPublicMetadata({
  title: "Platform Features",
  description: FEATURES_DESCRIPTION,
  canonicalPath: "/features",
});

export default function FeaturesPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: "PrepFord NCLEX Platform Features",
      description: FEATURES_DESCRIPTION,
      path: "/features",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Platform Features", path: "/features" },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <FeaturesPageClient />
    </>
  );
}
