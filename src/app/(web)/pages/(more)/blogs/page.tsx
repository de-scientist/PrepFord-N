import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Stethoscope, ShieldCheck } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";
import {
  buildBreadcrumbListSchema,
  buildWebPageSchema,
  serializeJsonLd,
} from "@/lib/seo/structuredData";

const HUB_ARTICLES = [
  {
    title: "Understanding the 6-Step Next Generation NCLEX Clinical Judgment Model",
    category: "NCLEX-RN Strategy",
    summary:
      "How to recognize cues, analyze clinical findings, prioritize hypotheses, generate solutions, take safe action, and evaluate client outcomes.",
    href: "/nclex-rn",
  },
  {
    title: "NCLEX-PN Scope of Practice & Focused Data Collection",
    category: "NCLEX-PN Strategy",
    summary:
      "Key distinctions between RN assessment/delegation and LPN/LVN data collection, reinforcing teaching, and stable client care.",
    href: "/nclex-pn",
  },
  {
    title: "Cardiovascular Disorders & Heart Failure Priorities",
    category: "Medical-Surgical Nursing",
    summary:
      "Differentiating left-sided pulmonary congestion from right-sided systemic venous congestion, BNP cues, and high-yield diuretic/digoxin safety.",
    href: "/study-guide/medical-surgical/cardiovascular-disorders",
  },
  {
    title: "Critical Medication Antidotes & Reversal Agents",
    category: "Pharmacology & Medication Safety",
    summary:
      "Rapid-reference antidotes for opioid toxicity, warfarin, heparin, acetaminophen, magnesium sulfate, and benzodiazepines.",
    href: "/study-guide/pharmacology/critical-antidotes",
  },
  {
    title: "RN, LPN/LVN, and UAP Delegation Principles",
    category: "Leadership & Delegation",
    summary:
      "Applying the Five Rights of Delegation and distinguishing clinical judgment tasks from routine, predictable care.",
    href: "/study-guide/leadership-delegation/rn-lpn-uap-delegation",
  },
  {
    title: "Isolation Precautions: Airborne, Droplet, and Contact",
    category: "Fundamentals of Nursing",
    summary:
      "PPE donning/doffing sequence, negative-pressure room criteria, and pathogen-specific transmission precautions.",
    href: "/study-guide/fundamentals/isolation-precautions",
  },
];

export default function LearningHubPage() {
  const jsonLd = [
    buildWebPageSchema({
      name: `${BRAND.fullName} Learning Hub & Study Articles`,
      description:
        "NCLEX-RN and NCLEX-PN preparation guides, clinical judgment articles, and 7-domain nursing study notes.",
      path: "/pages/blogs",
    }),
    buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Learning Hub", path: "/pages/blogs" },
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
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{BRAND.fullName} Learning Hub</span>
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-serif font-bold tracking-tight">
            NCLEX-RN &amp; NCLEX-PN Study Guides &amp; Briefings
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Focused clinical judgment guides, pharmacology safety summaries, and exam-strategy
            articles built for Registered Nurse and Practical/Vocational Nurse candidates.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {HUB_ARTICLES.map((article) => (
            <article
              key={article.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-xs flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <span className="inline-block text-xs font-semibold uppercase tracking-wider text-secondary">
                  {article.category}
                </span>
                <h2 className="text-lg font-serif font-bold text-foreground leading-snug">
                  <Link href={article.href} className="hover:text-secondary transition-colors">
                    {article.title}
                  </Link>
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">{article.summary}</p>
              </div>
              <Link
                href={article.href}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
              >
                <span>Read guide</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-serif font-bold text-foreground">
                Explore All 7 Clinical Study Domains
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Structured study notes aligned to NCLEX Client Needs categories.
              </p>
            </div>
            <Link
              href="/study-guide"
              className="inline-flex items-center gap-1.5 rounded-xl bg-secondary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <span>Open Study Guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STUDY_GUIDE_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/study-guide/${cat.slug}`}
                className="rounded-xl border border-border/70 bg-background p-4 hover:border-secondary transition-colors"
              >
                <div className="text-sm font-semibold text-foreground">{cat.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {cat.subjects.length} {cat.subjects.length === 1 ? "topic" : "topics"}
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-muted/40 p-6">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <Link href="/nclex-rn" className="inline-flex items-center gap-1.5 font-semibold text-secondary hover:underline">
              <GraduationCap className="h-4 w-4" aria-hidden="true" /> NCLEX-RN Pathway
            </Link>
            <Link href="/nclex-pn" className="inline-flex items-center gap-1.5 font-semibold text-secondary hover:underline">
              <Stethoscope className="h-4 w-4" aria-hidden="true" /> NCLEX-PN Pathway
            </Link>
            <Link href="/editorial-policy" className="inline-flex items-center gap-1.5 font-semibold text-secondary hover:underline">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Editorial Policy
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
