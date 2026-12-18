"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Check, CreditCard, ShieldCheck, Tag } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import {
  DEV_PROMO_CODES,
  getFrontendDataService,
  pathwayFromSlug,
} from "@/lib/frontend-data/service";
import type {
  FrontendSubscriptionPlan,
  FrontendUserProfile,
  PathwaySlug,
} from "@/lib/frontend-data/types";
import { DevSimulationBanner, ErrorState, LoadingCardSkeleton } from "@/components/ui/state-views";

export function SubscriptionsWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const isSimulated = getFrontendDataService().isSimulated;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [plans, setPlans] = useState<FrontendSubscriptionPlan[]>([]);
  const [user, setUser] = useState<FrontendUserProfile | null>(null);
  const [intervalFilter, setIntervalFilter] = useState<"all" | "month" | "quarter">("all");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; percentOff: number; label: string } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const svc = getFrontendDataService();
      const [p, u] = await Promise.all([
        svc.listSubscriptionPlans(pathway),
        svc.getActiveUser().catch(() => null),
      ]);
      setPlans(p);
      setUser(u);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, [pathway]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const key = promoInput.trim().toUpperCase();
    const found = DEV_PROMO_CODES[key];
    if (!found) {
      setPromoError("Invalid promo code. Try FUTURENURSE, PREPFORD10, or CLINICAL20.");
      setAppliedPromo(null);
      return;
    }
    setPromoError(null);
    setAppliedPromo({ code: key, ...found });
  };

  const handlePreviewActivate = async (plan: FrontendSubscriptionPlan) => {
    const updated = await getFrontendDataService().activateSimulatedPlan(plan.id);
    setUser(updated);
    setStatusMessage(
      `Development preview switched to "${plan.name}". No real payment or billing occurred.`
    );
  };

  const visiblePlans = plans.filter(
    (p) => intervalFilter === "all" || p.interval === intervalFilter
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <LoadingCardSkeleton rows={3} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ErrorState title="Unable to Load Subscription Plans" description={error} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <DevSimulationBanner
        title="Subscription & Plan Preview (No Live Billing)"
        description="Explore RN/PN subscription plans, billing intervals, and promo code discounts in local development preview."
      />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
            <CreditCard className="h-3.5 w-3.5" />
            {profile.displayName} Subscriptions
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            Transparent Licensure Prep Plans
          </h1>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {isSimulated ? "Current Preview Plan:" : "Current Plan:"}{" "}
            <strong>{user?.planName ?? "None"}</strong>
          </p>
        </div>

        <div className="flex gap-1.5">
          {(["all", "month", "quarter"] as const).map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIntervalFilter(i)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize ${
                intervalFilter === i
                  ? "bg-[#142B4A] text-white dark:bg-teal-600"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {i === "all" ? "All Intervals" : i === "month" ? "Monthly" : "Quarterly"}
            </button>
          ))}
        </div>
      </header>

      {/* Promo Code Bar (Dev Preview only) */}
      {isSimulated && (
        <form
          onSubmit={handleApplyPromo}
          className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-1 items-center gap-2">
            <Tag className="h-4 w-4 text-teal-600" />
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Promo code (e.g., FUTURENURSE or PREPFORD10)"
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#142B4A] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600"
          >
            Apply Code
          </button>
        </form>
      )}

      {promoError && <p className="text-xs font-semibold text-rose-600">{promoError}</p>}
      {appliedPromo && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          Applied {appliedPromo.code}: {appliedPromo.label}
        </p>
      )}
      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-900 dark:border-teal-800 dark:bg-teal-950/30 dark:text-teal-200"
        >
          {statusMessage}
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {visiblePlans.map((plan) => {
          const discounted = appliedPromo
            ? Math.round(plan.priceUsd * (1 - appliedPromo.percentOff / 100))
            : plan.priceUsd;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-xs dark:bg-slate-900 ${
                plan.popular
                  ? "border-teal-500 ring-1 ring-teal-500"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    {plan.interval === "month" ? "30-Day Access" : "90-Day Access"}
                  </span>
                  {plan.badge && (
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-900 dark:bg-teal-900/50 dark:text-teal-200">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                  {plan.name}
                </h2>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    ${discounted}
                  </span>
                  {(appliedPromo || plan.originalPriceUsd) && (
                    <span className="text-sm text-slate-400 line-through">
                      ${appliedPromo ? plan.priceUsd : plan.originalPriceUsd}
                    </span>
                  )}
                  <span className="text-xs text-slate-500">
                    / {plan.interval === "month" ? "month" : "quarter"}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isSimulated ? (
                <button
                  type="button"
                  onClick={() => handlePreviewActivate(plan)}
                  className="mt-6 w-full rounded-xl bg-[#142B4A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  Preview Plan in Dev Mode
                </button>
              ) : (
                <Link
                  href={`/dashboards/${pathwaySlug}/vista/subscriptions/packages`}
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#142B4A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1e3d68] dark:bg-teal-600 dark:hover:bg-teal-500"
                >
                  Compare &amp; Subscribe
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        <p>
          <strong>Commercial Transparency Notice:</strong> All pricing, renewal terms, and
          explicit opt-in consent disclosures are enforced prior to payment processing.
        </p>
      </div>
    </div>
  );
}
