import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, BookOpen, Scale, RefreshCw, AlertCircle, ArrowRight } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";

const EDITORIAL_DESCRIPTION =
  "Read PrepFord NCLEX's editorial policy, educational content standards, RN and PN scope-of-practice alignment, update practices, and clinical disclaimers.";

export const metadata: Metadata = buildPublicMetadata({
  title: "Editorial Policy & Educational Standards",
  description: EDITORIAL_DESCRIPTION,
  canonicalPath: "/editorial-policy",
});

export default function EditorialPolicyPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: `Editorial Policy & Educational Standards — ${BRAND.fullName}`,
      description: EDITORIAL_DESCRIPTION,
      path: "/editorial-policy",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Editorial Policy", path: "/editorial-policy" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <section className="bg-gradient-to-br from-[#0F233F] via-[#142B4A] to-[#0D5C56] py-16 sm:py-20 px-4 sm:px-6 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-teal-100">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Editorial Standards &amp; Trust</span>
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-serif font-bold tracking-tight">
            Editorial Policy &amp; Educational Standards
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            How {BRAND.fullName} structures nursing study guides, separates NCLEX-RN and NCLEX-PN
            scope-of-practice content, and maintains transparent educational boundaries.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5 text-secondary">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-foreground">
              1. Purpose &amp; Scope of Educational Content
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {BRAND.fullName} publishes structured nursing study notes, clinical rationales, and
            practice assessments designed to help candidates prepare for the NCLEX-RN and NCLEX-PN
            licensure examinations. Content is organized into two distinct pathways so Registered Nurse
            (RN) and Practical/Vocational Nurse (PN) candidates study within their respective clinical
            and scope-of-practice frameworks.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5 text-secondary">
            <Scale className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-foreground">
              2. RN vs. PN Framework Alignment
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            NCLEX-RN study materials emphasize the 6-step Clinical Judgment Measurement Model
            (Recognize Cues, Analyze Cues, Prioritize Hypotheses, Generate Solutions, Take Action,
            Evaluate Outcomes), delegation, and complex care prioritization. NCLEX-PN materials
            emphasize focused data collection, safe medication administration, foundational client
            safety, and the 4-step Procedural Care framework.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5 text-secondary">
            <RefreshCw className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-foreground">
              3. Content Updates &amp; Corrections
            </h2>
          </div>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Public study guides and exam-preparation explanations are periodically updated to clarify
            nursing concepts, medication safety alerts, and Client Needs domain coverage. If you spot
            an inaccuracy or outdated reference in any public study note, please report it through our{" "}
            <Link href="/pages/contact-us" className="text-secondary font-medium hover:underline">
              support page
            </Link>{" "}
            or email{" "}
            <a
              href={`mailto:${BRAND.supportEmail}`}
              className="text-secondary font-medium hover:underline"
            >
              {BRAND.supportEmail}
            </a>
            .
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-serif font-bold text-foreground">
              4. Independence &amp; Clinical Disclaimers
            </h2>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground leading-relaxed">
            <li>
              <strong>No NCSBN Affiliation:</strong> {BRAND.fullName} is an independent educational
              platform. NCLEX-RN® and NCLEX-PN® are registered trademarks of the National Council of
              State Boards of Nursing, Inc. (NCSBN), which is not affiliated with and does not
              endorse {BRAND.fullName}.
            </li>
            <li>
              <strong>Not Medical or Clinical Advice:</strong> All study notes, rationales, and
              sample scenarios are for educational and examination-preparation purposes only. They do
              not replace accredited nursing education, institutional clinical protocols, or
              professional clinical judgment.
            </li>
            <li>
              <strong>Assessment Integrity:</strong> Full candidate question banks, scoring rules,
              and live exam sessions remain protected behind authenticated learner access and are
              never published on open web routes.
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border">
          <div className="flex flex-wrap gap-4 text-sm font-medium">
            <Link href="/study-guide" className="text-secondary hover:underline inline-flex items-center gap-1">
              Browse Study Guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link href="/nclex-rn" className="text-secondary hover:underline inline-flex items-center gap-1">
              NCLEX-RN Pathway <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link href="/nclex-pn" className="text-secondary hover:underline inline-flex items-center gap-1">
              NCLEX-PN Pathway <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <Link href="/pages/faqs" className="text-sm text-muted-foreground hover:text-foreground">
            View FAQs
          </Link>
        </div>
      </section>
    </div>
  );
}
