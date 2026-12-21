"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GraduationCap, ShieldCheck, Stethoscope } from "lucide-react";
import SubscriptionItem from "@/app/(web)/pages/subscription/item/SubscriptionItem";
import { APP_NAME } from "@/lib/config/config";

type PathwayTab = "ALL" | "NCLEX_RN" | "NCLEX_PN";

function SubscriptionsCatalogueContent() {
  const searchParams = useSearchParams();
  const initialProgramme = (searchParams.get("programme") || searchParams.get("pathway") || "").toUpperCase();

  const [activeTab, setActiveTab] = React.useState<PathwayTab>(() => {
    if (initialProgramme.includes("PN")) return "NCLEX_PN";
    if (initialProgramme.includes("RN")) return "NCLEX_RN";
    return "ALL";
  });

  return (
    <div className="min-h-screen bg-background text-foreground py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-secondary">
            Authoritative {APP_NAME} Subscription Catalogue
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
            NCLEX-RN &amp; NCLEX-PN Study Plans
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            Every plan below is fetched live from the {APP_NAME} subscription service. Select your licensure pathway to inspect verified pricing, access durations, entitlements, and full commercial disclosure terms prior to checkout.
          </p>

          {/* Pathway Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter subscription plans by nursing pathway"
            className="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-muted p-1.5 ring-1 ring-border/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "ALL"}
              data-testid="subscriptions-tab-all"
              onClick={() => setActiveTab("ALL")}
              className={`rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "ALL"
                  ? "bg-[#142B4A] dark:bg-[#0F766E] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              All NCLEX Pathways
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "NCLEX_RN"}
              data-testid="subscriptions-tab-rn"
              onClick={() => setActiveTab("NCLEX_RN")}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "NCLEX_RN"
                  ? "bg-[#142B4A] dark:bg-[#0F766E] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              <span>NCLEX-RN</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "NCLEX_PN"}
              data-testid="subscriptions-tab-pn"
              onClick={() => setActiveTab("NCLEX_PN")}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === "NCLEX_PN"
                  ? "bg-[#142B4A] dark:bg-[#0F766E] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              <span>NCLEX-PN</span>
            </button>
          </div>
        </div>

        {/* NCLEX-RN Plans */}
        {(activeTab === "ALL" || activeTab === "NCLEX_RN") && (
          <section aria-label="NCLEX-RN Subscription Plans" className="space-y-6">
            <SubscriptionItem
              parentTableName="program"
              parentName="NCLEX_RN"
              dashboardName="nclex-rn"
              eyebrow="Registered Nurse Licensure Pathway"
              heading="NCLEX-RN Subscription Plans"
              showSearch={activeTab === "NCLEX_RN"}
              testIdPrefix="rn-public-sub"
            />
          </section>
        )}

        {/* NCLEX-PN Plans */}
        {(activeTab === "ALL" || activeTab === "NCLEX_PN") && (
          <section
            aria-label="NCLEX-PN Subscription Plans"
            className={activeTab === "ALL" ? "pt-8 border-t border-border space-y-6" : "space-y-6"}
          >
            <SubscriptionItem
              parentTableName="program"
              parentName="NCLEX_PN"
              dashboardName="nclex-pn"
              eyebrow="Practical / Vocational Nurse Licensure Pathway"
              heading="NCLEX-PN Subscription Plans"
              showSearch={activeTab === "NCLEX_PN"}
              testIdPrefix="pn-public-sub"
            />
          </section>
        )}

        {/* Entitlement & Backend Authority Notice */}
        <div className="rounded-2xl border border-border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Server-Authoritative Pricing &amp; Entitlements: </strong>
              Displayed plan names, amounts, currencies, durations, and features come directly from the {APP_NAME} backend. Subscriptions activate upon verified payment confirmation.
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/nclex-rn"
              className="text-xs font-semibold text-secondary hover:underline"
            >
              NCLEX-RN Overview →
            </Link>
            <Link
              href="/nclex-pn"
              className="text-xs font-semibold text-secondary hover:underline"
            >
              NCLEX-PN Overview →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SubscriptionsCataloguePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background text-foreground py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl space-y-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-secondary">
              Authoritative {APP_NAME} Subscription Catalogue
            </p>
            <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              NCLEX-RN &amp; NCLEX-PN Study Plans
            </h1>
            <p className="mx-auto max-w-3xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              Every plan is fetched live from the {APP_NAME} subscription service. Explore{" "}
              <Link href="/nclex-rn" className="text-secondary font-medium hover:underline">
                NCLEX-RN Exam Preparation
              </Link>{" "}
              and{" "}
              <Link href="/nclex-pn" className="text-secondary font-medium hover:underline">
                NCLEX-PN Exam Preparation
              </Link>{" "}
              or review our{" "}
              <Link href="/pages/faqs" className="text-secondary font-medium hover:underline">
                NCLEX Preparation FAQs
              </Link>
              .
            </p>
          </div>
        </div>
      }
    >
      <SubscriptionsCatalogueContent />
    </Suspense>
  );
}
