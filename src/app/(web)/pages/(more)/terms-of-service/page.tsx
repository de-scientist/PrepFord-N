import Link from "next/link";
import { BRAND } from "@/lib/brand";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";

export default function TermsPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: `Terms of Service — ${BRAND.fullName}`,
      description: `Terms governing use of ${BRAND.fullName} educational resources and assessment tools.`,
      path: "/pages/terms-of-service",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Terms of Service", path: "/pages/terms-of-service" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
          Terms of Service
        </h1>
        <p className="text-sm text-muted-foreground">
          Governing use of {BRAND.fullName} (NCLEX-RN and NCLEX-PN Preparation Platform).
        </p>

        <section className="space-y-2">
          <h2 className="text-xl font-serif font-semibold">1. Educational Purpose</h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {BRAND.fullName} provides examination preparation materials, study notes, and practice
            assessments for NCLEX-RN and NCLEX-PN candidates. Materials are for personal educational
            use only and do not constitute medical advice, clinical supervision, or an accredited
            nursing curriculum.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-serif font-semibold">2. Independent Platform</h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {BRAND.fullName} is not affiliated with, sponsored by, or endorsed by the National
            Council of State Boards of Nursing, Inc. (NCSBN). NCLEX-RN® and NCLEX-PN® are
            registered trademarks of NCSBN.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-serif font-semibold">3. Accounts &amp; Assessment Integrity</h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Authenticated learners are responsible for safeguarding account credentials and using
            assessment tools honestly. Automated scraping, redistribution of protected question
            banks, or attempts to bypass server-side scoring and session controls are prohibited.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-serif font-semibold">4. Subscriptions &amp; Support</h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Paid study plans are governed by the pricing, duration, and disclosure terms presented
            prior to checkout on the{" "}
            <Link href="/pages/subscriptions" className="text-secondary hover:underline">
              Subscriptions page
            </Link>
            . For billing or legal inquiries, contact{" "}
            <Link href="/pages/contact-us" className="text-secondary hover:underline">
              Candidate Support
            </Link>{" "}
            or email{" "}
            <a href={`mailto:${BRAND.legalEmail}`} className="text-secondary hover:underline">
              {BRAND.legalEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
