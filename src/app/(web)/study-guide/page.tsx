import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListSchema,
  buildLearningResourceSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";
import { StudyGuideIndexClient } from "./page-client";

const STUDY_GUIDE_DESCRIPTION =
  "Browse PrepFord NCLEX clinical study notes across 7 core nursing domains: Medical-Surgical, Pharmacology, Maternal-Newborn, Pediatrics, Mental Health, Fundamentals, and Leadership & Delegation.";

export const metadata: Metadata = buildPublicMetadata({
  title: "Nursing Study Guide & Clinical Notes",
  absoluteTitle: "Nursing Study Guide & Clinical Notes | PrepFord",
  description: STUDY_GUIDE_DESCRIPTION,
  canonicalPath: "/study-guide",
  imagePath: "/images/illustrations/prepford-study-guide-overview.png",
  imageAlt: "PrepFord NCLEX 7-Domain Nursing Study Guide",
});

export default function StudyGuidePage() {
  const jsonLd = [
    buildLearningResourceSchema({
      name: "PrepFord NCLEX 7-Domain Nursing Study Guide & Clinical Notes",
      description: STUDY_GUIDE_DESCRIPTION,
      path: "/study-guide",
      learningResourceType: "Study Guide",
      educationalLevel: "NCLEX-RN and NCLEX-PN Candidates",
      about: STUDY_GUIDE_CATEGORIES.map((c) => c.title),
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Study Guide", path: "/study-guide" },
    ]),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Suspense
        fallback={
          <div className="min-h-[calc(100vh-4.5rem)] bg-background text-foreground px-4 py-12 max-w-6xl mx-auto">
            <h1 className="text-3xl font-serif font-bold">
              Nursing Study Guide &amp; Clinical Notes
            </h1>
            <p className="mt-3 text-muted-foreground max-w-2xl">
              {STUDY_GUIDE_DESCRIPTION}
            </p>
            <nav aria-label="Study Guide Domains" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STUDY_GUIDE_CATEGORIES.map((cat) => (
                <div key={cat.id} className="rounded-xl border border-border p-4">
                  <Link href={`/study-guide/${cat.slug}`} className="font-semibold text-secondary hover:underline">
                    {cat.title}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">{cat.description}</p>
                </div>
              ))}
            </nav>
          </div>
        }
      >
        <StudyGuideIndexClient />
      </Suspense>
    </>
  );
}
