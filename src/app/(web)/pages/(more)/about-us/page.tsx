import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, GraduationCap, Stethoscope, BookOpen, Target, BarChart3 } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/config/siteLinks";
import { serializeJsonLd } from "@/lib/seo/structuredData";

export const metadata: Metadata = {
  title: "About PrepFord NCLEX",
  description:
    "Learn about PrepFord NCLEX — an independent nursing licensure preparation platform dedicated exclusively to NCLEX-RN and NCLEX-PN candidates.",
  alternates: {
    canonical: "/pages/about-us",
  },
};

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "About PrepFord NCLEX", item: `${SITE_URL}/pages/about-us` },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <section className="bg-gradient-to-br from-[#0F233F] via-[#142B4A] to-[#0D5C56] py-16 sm:py-24 px-4 sm:px-6 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-teal-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-teal-100">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>About {BRAND.fullName}</span>
          </span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-serif font-bold tracking-tight">
            Focused NCLEX-RN &amp; NCLEX-PN Preparation
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {BRAND.fullName} is an independent clinical examination preparation platform designed exclusively for Registered Nurse (NCLEX-RN) and Practical/Vocational Nurse (NCLEX-PN) candidates.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white">
              Two Distinct Licensure Pathways
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Rather than blending nursing tracks into a generic portal, {BRAND.fullName} separates NCLEX-RN and NCLEX-PN into dedicated learner workspaces—each with its own Client Needs taxonomy, clinical framework, study resources, and attempt analytics.
            </p>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Every practice item is paired with clear clinical rationales so candidates understand why the priority action protects client safety.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: GraduationCap, title: "NCLEX-RN", desc: "6-step CJMM & RN scope" },
              { icon: Stethoscope, title: "NCLEX-PN", desc: "4-step Procedural Care" },
              { icon: Target, title: "CAT, RAT & StandAlone", desc: "Structured assessment modes" },
              { icon: BarChart3, title: "Client Needs Analytics", desc: "Transparent mastery tracking" },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <Icon className="h-6 w-6 text-[#0F766E] dark:text-teal-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-xl font-serif font-bold text-slate-900 dark:text-white">
                Start Preparing on Your Pathway
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Choose NCLEX-RN or NCLEX-PN to explore practice exams and structured study notes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/nclex-rn"
                className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1b3a63] transition"
              >
                <BookOpen className="h-4 w-4" />
                NCLEX-RN
              </Link>
              <Link
                href="/nclex-pn"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115e59] transition"
              >
                <Stethoscope className="h-4 w-4" />
                NCLEX-PN
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
