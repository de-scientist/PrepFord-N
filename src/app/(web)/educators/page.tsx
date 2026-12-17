import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";

const EDUCATORS_DESCRIPTION =
  "Information for nursing educators and training institutions about PrepFord NCLEX learning tools, progress reporting, and institutional enquiries.";

export const metadata: Metadata = buildPublicMetadata({
  title: "For Nursing Educators",
  description: EDUCATORS_DESCRIPTION,
  canonicalPath: "/educators",
});

export default function EducatorsPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: "For Nursing Educators — PrepFord NCLEX",
      description: EDUCATORS_DESCRIPTION,
      path: "/educators",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "For Nursing Educators", path: "/educators" },
    ]),
  ];

  return (
    <section className="pt-20 pb-24 px-4 lg:pt-28 lg:pb-28 lg:px-8 bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-secondary">
            For Educators
          </p>
          <h1 className="mt-4 text-3xl font-serif font-semibold tracking-tight text-foreground sm:text-4xl">
            Teaching tools for nursing educators
          </h1>
          <p className="mt-6 text-muted-foreground max-w-xl mx-auto lg:text-lg">
            PrepFord NCLEX supports nursing educators and training institutions
            with practice questions, readiness assessments, and progress
            reporting for RN and PN candidates.
          </p>
        </div>

        <div className="mt-16 space-y-6">
          <div className="rounded-2xl bg-card border border-border/60 p-6 shadow-sm">
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Practice and assessment tools
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Assign original NCLEX-style questions and readiness assessments
              to learners. Track completion and performance by topic and Client Needs domain.
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-border/60 p-6 shadow-sm">
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Progress reporting
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              View learner accuracy by topic, question type, and time.
              Identify weak areas and demonstrated strengths across RN and PN cohorts.
            </p>
          </div>

          <div className="rounded-2xl bg-card border border-border/60 p-6 shadow-sm">
            <h2 className="text-lg font-serif font-semibold text-foreground">
              Institutional enquiry
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Interested in group access or institutional licensing? Contact us
              to discuss your program&apos;s needs.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline transition-colors"
            >
              <span>Send an enquiry</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
