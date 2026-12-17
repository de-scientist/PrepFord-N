import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  GraduationCap,
  HelpCircle,
  Home,
  Search,
  Stethoscope,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { STUDY_GUIDE_CATEGORIES } from "@/lib/study-guide-data";

export const metadata: Metadata = {
  title: `Page Not Found | ${BRAND.fullName}`,
  description:
    "The requested page could not be found. Explore PrepFord NCLEX-RN, NCLEX-PN, and 7-domain nursing study guides.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-center px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl space-y-10">
        <div className="rounded-3xl border border-border bg-card p-8 sm:p-12 shadow-sm text-center space-y-6">
          <Link
            href="/"
            className="inline-flex items-center gap-3 text-foreground hover:opacity-90 transition-opacity"
          >
            <Image
              src={BRAND.logo.assetPath}
              alt={BRAND.logo.alt}
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl object-contain"
            />
            <span className="font-serif text-xl font-bold tracking-tight">
              {BRAND.fullName}
            </span>
          </Link>

          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-secondary/30 bg-secondary/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-secondary">
              404 — Page Not Found
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-foreground">
              We couldn&apos;t find that page
            </h1>
            <p className="mx-auto max-w-xl text-sm sm:text-base text-muted-foreground leading-relaxed">
              The link may have moved or the URL may be mistyped. {BRAND.fullName} is an
              independent nursing licensure preparation platform for{" "}
              <strong className="text-foreground">NCLEX-RN</strong> and{" "}
              <strong className="text-foreground">NCLEX-PN</strong> candidates.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] dark:bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Return Home</span>
            </Link>
            <Link
              href="/study-guide"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:border-secondary transition-colors"
            >
              <Search className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>Browse Study Guide</span>
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:border-secondary transition-colors"
            >
              <Compass className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>Site Directory</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/nclex-rn"
            className="rounded-2xl border border-border bg-card p-5 hover:border-secondary transition-colors space-y-2"
          >
            <GraduationCap className="h-5 w-5 text-secondary" aria-hidden="true" />
            <h2 className="font-serif text-base font-bold text-foreground">
              NCLEX-RN Pathway
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Registered Nurse clinical judgment practice, CAT, RAT, and StandAlone assessments.
            </p>
          </Link>

          <Link
            href="/nclex-pn"
            className="rounded-2xl border border-border bg-card p-5 hover:border-secondary transition-colors space-y-2"
          >
            <Stethoscope className="h-5 w-5 text-secondary" aria-hidden="true" />
            <h2 className="font-serif text-base font-bold text-foreground">
              NCLEX-PN Pathway
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              LPN/LVN scope-of-practice scenarios, medication safety, and Procedural Care study.
            </p>
          </Link>

          <Link
            href="/pages/faqs"
            className="rounded-2xl border border-border bg-card p-5 hover:border-secondary transition-colors space-y-2 sm:col-span-2 lg:col-span-1"
          >
            <HelpCircle className="h-5 w-5 text-secondary" aria-hidden="true" />
            <h2 className="font-serif text-base font-bold text-foreground">
              Exam Prep FAQs
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Answers on CAT, RAT, Tutor vs Assessment Mode, and platform support.
            </p>
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <BookOpen className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>Popular Study Guide Domains</span>
            </div>
            <Link
              href="/pages/contact-us"
              className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Need help? Contact Support</span>
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {STUDY_GUIDE_CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/study-guide/${cat.slug}`}
                className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-secondary hover:text-secondary transition-colors"
              >
                {cat.shortTitle}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
