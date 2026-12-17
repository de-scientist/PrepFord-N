import Link from "next/link";
import { Target, BookOpen, BarChart3, ShieldCheck, ArrowRight } from "lucide-react";
import { BRAND } from "@/lib/brand";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";

const WORKFLOW_PILLARS = [
  {
    icon: Target,
    title: "Tutor Mode & Assessment Mode Separation",
    description:
      "Candidates study with step-by-step rationales in Tutor Mode or test under strict exam conditions in Assessment Mode where answers remain hidden until submission.",
  },
  {
    icon: BarChart3,
    title: "Client Needs & Readiness Tracking",
    description:
      "Performance analytics break down accuracy across Client Needs categories and readiness tiers so learners focus on high-impact clinical gaps.",
  },
  {
    icon: BookOpen,
    title: "7-Domain Clinical Study Library",
    description:
      "Structured notes across Medical-Surgical, Pharmacology, Maternal-Newborn, Pediatrics, Mental Health, Fundamentals, and Leadership & Delegation.",
  },
  {
    icon: ShieldCheck,
    title: "Dedicated RN & PN Workspaces",
    description:
      "NCLEX-RN and NCLEX-PN learners each get pathway-appropriate clinical frameworks, question pools, and scope-of-practice guidance.",
  },
];

export default function ReviewsPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: `Candidate Experience & Platform Overview — ${BRAND.fullName}`,
      description:
        "How nursing candidates use PrepFord NCLEX for NCLEX-RN and NCLEX-PN clinical judgment practice and structured review.",
      path: "/pages/reviews",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Candidate Experience", path: "/pages/reviews" },
    ]),
  ];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <section className="bg-gradient-to-br from-[#0F233F] via-[#142B4A] to-[#0D5C56] text-white py-16 sm:py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-block mb-4 px-4 py-1.5 rounded-full border border-teal-300/30 bg-teal-500/15 text-xs font-semibold tracking-wider uppercase text-teal-100">
            Candidate Experience
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold leading-tight">
            Built for Focused NCLEX-RN &amp; NCLEX-PN Preparation
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {BRAND.fullName} combines adaptive CAT pacing, Readiness Assessment Tests (RAT),
            and structured study notes to help candidates build clinical judgment with clarity.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-16 px-6">
        <div className="max-w-5xl mx-auto grid sm:grid-cols-2 gap-6">
          {WORKFLOW_PILLARS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-3"
            >
              <Icon className="h-6 w-6 text-secondary" aria-hidden="true" />
              <h2 className="text-lg font-serif font-bold text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
            </div>
          ))}
        </div>

        <div className="max-w-5xl mx-auto mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/nclex-rn"
            className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] dark:bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
          >
            <span>Explore NCLEX-RN</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/nclex-pn"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:border-secondary transition-colors"
          >
            <span>Explore NCLEX-PN</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/study-guide"
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-semibold text-foreground hover:border-secondary transition-colors"
          >
            <span>Browse Study Guide</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
