"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    CreditCard,
    RefreshCw,
    Search,
    ShieldCheck,
    Sparkles,
} from "lucide-react";
import { APP_NAME, EMAILS } from "@/lib/config/config";
import { resolveNclexDashboardSlug } from "@/lib/config/nclexRouteBoundary";
import {
    useDistinctDominionSubscriptionItems,
    type DominionItem,
} from "@/lib/hooks/nexus/subscription/items/distinct/useDistinctDominionSubscriptionItems";
import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { FrontendSubscriptionPlan } from "@/lib/frontend-data/types";
import { dominionService } from "@/lib/services/nexus/dominion/dominionService";

interface SubscriptionItemProps {
    parentTableName: string;
    parentName: string;
    dashboardName: string;
    heading?: string;
    subheading?: string;
    eyebrow?: string;
    perPage?: number;
    showSearch?: boolean;
    showHeader?: boolean;
    testIdPrefix?: string;
    onSubscribe?: (item: { guidId?: string; id: number; name: string }) => void;
}

function parseFeatureBullets(rawFeatures?: string | null): string[] {
    if (!rawFeatures) return [];
    const blockMatches = Array.from(
        rawFeatures.matchAll(/<(?:p|li)[^>]*>([\s\S]*?)<\/(?:p|li)>/gi)
    ).map((m) =>
        m[1]
            .replace(/<[^>]+>/g, " ")
            .replace(/&nbsp;/gi, " ")
            .replace(/&amp;/gi, "&")
            .replace(/&lt;/gi, "<")
            .replace(/&gt;/gi, ">")
            .replace(/\s+/g, " ")
            .trim()
    );

    const candidates =
        blockMatches.length > 0
            ? blockMatches
            : rawFeatures
                  .replace(/<br\s*\/?>/gi, "\n")
                  .replace(/<[^>]+>/g, " ")
                  .split(/\r?\n|•/)
                  .map((line) => line.replace(/\s+/g, " ").trim());

    return candidates.filter(Boolean);
}

export function formatSubscriptionDuration(
    priceDuration?: string | number | null,
    durationText?: string | null,
    planText?: string | null
): { shortLabel: string | null; badgeLabel: string } {
    if (durationText && durationText.trim()) {
        return {
            shortLabel: `/ ${durationText.trim()}`,
            badgeLabel: durationText.trim(),
        };
    }

    const numericMinutes =
        priceDuration !== undefined && priceDuration !== null && String(priceDuration).trim() !== ""
            ? Number(priceDuration)
            : NaN;

    if (Number.isFinite(numericMinutes) && numericMinutes > 0) {
        const totalDays = numericMinutes / (60 * 24);
        if (totalDays >= 28) {
            const daysRounded = Math.round(totalDays);
            const months = Math.round(totalDays / 30);
            return {
                shortLabel: `/ ${daysRounded} days`,
                badgeLabel: `${daysRounded}-Day Access (${months} month${months !== 1 ? "s" : ""})`,
            };
        }
        if (totalDays >= 1) {
            const days = Math.max(1, Math.round(totalDays));
            return {
                shortLabel: `/ ${days} day${days !== 1 ? "s" : ""}`,
                badgeLabel: `${days}-Day Access`,
            };
        }
    }

    if (planText && planText.trim()) {
        return {
            shortLabel: `/ ${planText.trim()}`,
            badgeLabel: planText.trim(),
        };
    }

    return {
        shortLabel: null,
        badgeLabel: "Standard Access Term",
    };
}

export function formatSubscriptionAmount(amount?: number | null, currency?: string | null): string | null {
    if (amount === undefined || amount === null || Number.isNaN(Number(amount))) return null;
    const iso = (currency || "USD").trim().toUpperCase();
    try {
        return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: iso,
            minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
            maximumFractionDigits: 2,
        }).format(amount);
    } catch {
        return `${iso} ${amount}`;
    }
}

function SimulatedSubscriptionPreview({
    parentName,
    dashboardName,
    heading = "Exam Prep Plans",
    subheading,
    eyebrow,
    showHeader = true,
}: SubscriptionItemProps) {
    const safeDashboardSlug = resolveNclexDashboardSlug(dashboardName || parentName) ?? "nclex-rn";
    const pathway = safeDashboardSlug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN";
    const pathwayLabel = pathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN";
    const [plans, setPlans] = useState<FrontendSubscriptionPlan[]>([]);

    useEffect(() => {
        getFrontendDataService()
            .listSubscriptionPlans(pathway)
            .then(setPlans)
            .catch(() => setPlans([]));
    }, [pathway]);

    return (
        <div className="space-y-8">
            {showHeader && (
                <div className="max-w-2xl space-y-2">
                    {eyebrow && (
                        <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                            {eyebrow}
                        </p>
                    )}
                    <h2 className="font-serif text-3xl font-bold text-slate-900 dark:text-white">
                        {heading}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                        {subheading ||
                            `Transparent ${pathwayLabel} preparation tiers. Live payment processing is paused in frontend development mode.`}
                    </p>
                </div>
            )}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                                    {pathwayLabel}
                                </span>
                                <span className="text-xs font-semibold text-slate-500">
                                    {plan.interval === "month"
                                        ? "30-day access"
                                        : plan.interval === "quarter"
                                            ? "90-day access"
                                            : "180-day access"}
                                </span>
                            </div>
                            <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                                {plan.name}
                            </h3>
                            <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
                                {formatSubscriptionAmount(plan.priceUsd, "USD")}
                            </p>
                            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                                {plan.features.map((f) => (
                                    <li key={f} className="flex items-start gap-2">
                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                                        <span>{f}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <Link
                            href={`/dashboards/${safeDashboardSlug}/vista/subscriptions`}
                            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#142B4A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1d3c66] dark:bg-teal-600 dark:hover:bg-teal-500"
                        >
                            Preview Plan in {pathwayLabel} Workspace
                        </Link>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function SubscriptionItem(props: SubscriptionItemProps) {
    if (getFrontendDataService().isSimulated) {
        return <SimulatedSubscriptionPreview {...props} />;
    }
    return <LiveSubscriptionItem {...props} />;
}

function LiveSubscriptionItem({
    parentTableName,
    parentName,
    dashboardName,
    heading = "Exam Prep Plans",
    subheading,
    eyebrow,
    perPage = 50,
    showSearch = true,
    showHeader = true,
    testIdPrefix = "subscription",
    onSubscribe,
}: SubscriptionItemProps) {
    const {
        filteredSubscriptionItems,
        subscriptionItemSearch,
        setSubscriptionItemSearch,
        skewTotal,
        isLoading,
        error,
        refetch,
    } = useDistinctDominionSubscriptionItems({
        parentTableName,
        parentName,
        page: 1,
        perPage,
        sortDirection: "asc",
    });

    const { user } = useCurrentSystemUser();

    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [reviewItem, setReviewItem] = useState<DominionItem | null>(null);
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedDurationFilter, setSelectedDurationFilter] = useState<string>("all");

    const safeDashboardSlug = resolveNclexDashboardSlug(dashboardName || parentName) ?? "nclex-rn";
    const pathwayLabel = safeDashboardSlug === "nclex-pn" ? "NCLEX-PN" : "NCLEX-RN";

    const sortedItems = useMemo(
        () =>
            [...filteredSubscriptionItems].sort(
                (a, b) => (a.cardNumber ?? 999) - (b.cardNumber ?? 999) || a.id - b.id
            ),
        [filteredSubscriptionItems]
    );

    const durationOptions = useMemo(() => {
        const labels = new Set<string>();
        sortedItems.forEach((item) => {
            const { badgeLabel } = formatSubscriptionDuration(
                item.priceDuration,
                item.duration,
                item.plan
            );
            if (badgeLabel) labels.add(badgeLabel);
        });
        return Array.from(labels);
    }, [sortedItems]);

    const visibleItems = useMemo(() => {
        if (selectedDurationFilter === "all") return sortedItems;
        return sortedItems.filter((item) => {
            const { badgeLabel } = formatSubscriptionDuration(
                item.priceDuration,
                item.duration,
                item.plan
            );
            return badgeLabel === selectedDurationFilter;
        });
    }, [sortedItems, selectedDurationFilter]);

    const openTransparentCheckoutReview = (item: DominionItem) => {
        if (onSubscribe) {
            onSubscribe(item);
            return;
        }
        setErrorMessage(null);
        setTermsAccepted(false);
        setReviewItem(item);
    };

    const closeTransparentCheckoutReview = () => {
        if (isSubmitting) return;
        setReviewItem(null);
        setTermsAccepted(false);
    };

    const handleConfirmSubscribe = async () => {
        if (!reviewItem || !termsAccepted || isSubmitting) return;

        setErrorMessage(null);
        setIsSubmitting(true);

        try {
            const returnUrl = `${window.location.origin}/pages/subscription/package?dashboard=${encodeURIComponent(safeDashboardSlug)}`;

            const result = await dominionService("SubscriptionPackage", "Store", {
                subscriptionItemId: reviewItem.id,
                subscriptionItemGuidId: reviewItem.guidId,
                returnUrl,
            });

            if (result?.error) {
                console.error("🔔 Subscription Failed :", result.error);
                setErrorMessage(
                    typeof result.error === "string"
                        ? result.error
                        : "Subscription checkout initiation failed. Please verify your session and try again."
                );
                setReviewItem(null);
                return;
            }

            const redirectUrl = (result as { redirectUrl?: string } | undefined)?.redirectUrl;
            if (redirectUrl) {
                window.location.href = redirectUrl;
                return;
            }

            setErrorMessage(
                "Checkout session did not return an authoritative payment provider redirect URL. No payment or subscription activation has occurred."
            );
            setReviewItem(null);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            data-testid={`${testIdPrefix}-catalogue`}
            data-pathway={pathwayLabel}
            className="mx-auto max-w-7xl w-full"
        >
            {showHeader && (
                <div className="mb-8 text-center max-w-3xl mx-auto">
                    {eyebrow && (
                        <p className="text-xs font-semibold uppercase tracking-widest text-secondary mb-2">
                            {eyebrow}
                        </p>
                    )}
                    <h2 className="text-3xl font-serif font-bold tracking-tight text-foreground sm:text-4xl">
                        {heading}
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                        {subheading ??
                            (isLoading
                                ? `Retrieving live ${pathwayLabel} subscription plans from the ${APP_NAME} backend…`
                                : `${skewTotal} authoritative ${pathwayLabel} plan${skewTotal !== 1 ? "s" : ""} currently published.`)}
                    </p>
                </div>
            )}

            {/* Dynamic Controls: Search + Backend-Derived Duration Filter */}
            {(showSearch || durationOptions.length > 1) && !error && (
                <div className="mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                    {showSearch ? (
                        <div className="relative w-full sm:max-w-sm">
                            <Search
                                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="search"
                                value={subscriptionItemSearch}
                                onChange={(e) => setSubscriptionItemSearch(e.target.value)}
                                placeholder={`Search ${pathwayLabel} plans…`}
                                aria-label={`Search ${pathwayLabel} subscription plans`}
                                className="w-full rounded-xl border border-border bg-card pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground shadow-xs focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/30"
                            />
                        </div>
                    ) : (
                        <div />
                    )}

                    {durationOptions.length > 1 && (
                        <div
                            role="group"
                            aria-label="Filter plans by backend billing duration"
                            className="inline-flex flex-wrap items-center gap-1.5 rounded-2xl bg-muted p-1.5 ring-1 ring-border/70"
                        >
                            <button
                                type="button"
                                aria-pressed={selectedDurationFilter === "all"}
                                onClick={() => setSelectedDurationFilter("all")}
                                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                                    selectedDurationFilter === "all"
                                        ? "bg-primary text-primary-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                All Durations ({sortedItems.length})
                            </button>
                            {durationOptions.map((dur) => (
                                <button
                                    key={dur}
                                    type="button"
                                    aria-pressed={selectedDurationFilter === dur}
                                    onClick={() => setSelectedDurationFilter(dur)}
                                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                                        selectedDurationFilter === dur
                                            ? "bg-primary text-primary-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {dur}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Checkout Initiation Error Banner */}
            {errorMessage && (
                <div
                    role="alert"
                    data-testid={`${testIdPrefix}-checkout-error`}
                    className="mb-8 mx-auto max-w-2xl flex items-start justify-between gap-3 rounded-2xl border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 px-5 py-4 text-left shadow-xs"
                >
                    <div className="flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                        <p className="text-sm font-medium text-red-800 dark:text-red-200">
                            {errorMessage}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setErrorMessage(null)}
                        className="rounded-lg p-1 text-red-700 dark:text-red-300 font-bold hover:bg-red-100 dark:hover:bg-red-900/50 cursor-pointer"
                        aria-label="Dismiss checkout error"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* 1. LOADING STATE */}
            {isLoading && (
                <div
                    role="status"
                    aria-live="polite"
                    data-testid={`${testIdPrefix}-loading`}
                    className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                    {[0, 1, 2].map((idx) => (
                        <div
                            key={idx}
                            className="rounded-3xl border border-border bg-card p-7 shadow-xs animate-pulse space-y-5"
                        >
                            <div className="flex items-center justify-between">
                                <div className="h-5 w-28 rounded-full bg-muted" />
                                <div className="h-4 w-24 rounded bg-muted" />
                            </div>
                            <div className="h-7 w-3/4 rounded-lg bg-muted" />
                            <div className="h-10 w-1/2 rounded-lg bg-muted" />
                            <div className="space-y-2.5 pt-2">
                                <div className="h-3.5 w-full rounded bg-muted" />
                                <div className="h-3.5 w-5/6 rounded bg-muted" />
                                <div className="h-3.5 w-4/6 rounded bg-muted" />
                            </div>
                            <div className="h-11 w-full rounded-xl bg-muted pt-4" />
                        </div>
                    ))}
                    <span className="sr-only">Loading {pathwayLabel} subscription plans from backend…</span>
                </div>
            )}

            {/* 2. BACKEND ERROR STATE WITH RETRY */}
            {!isLoading && error && (
                <div
                    role="alert"
                    data-testid={`${testIdPrefix}-error`}
                    className="rounded-3xl border border-red-300/80 dark:border-red-800/70 bg-card p-8 sm:p-10 text-center shadow-sm max-w-2xl mx-auto space-y-4"
                >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400">
                        <AlertCircle className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-serif font-bold text-foreground">
                        Unable to Load {pathwayLabel} Subscription Plans
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        {APP_NAME} could not retrieve live pricing and entitlement records from the subscription service ({error}). Static or unverified pricing is never substituted.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                            type="button"
                            data-testid={`${testIdPrefix}-retry-button`}
                            onClick={refetch}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
                        >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            <span>Retry Loading Plans</span>
                        </button>
                        <Link
                            href="/pages/contact-us"
                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition-colors"
                        >
                            <span>Contact Support</span>
                        </Link>
                    </div>
                </div>
            )}

            {/* 3. AUTHORITATIVE EMPTY STATE WITH RETRY (NO MOCK FALLBACK) */}
            {!isLoading && !error && visibleItems.length === 0 && (
                <div
                    data-testid={`${testIdPrefix}-empty`}
                    className="rounded-3xl border border-border bg-card p-8 sm:p-10 text-center shadow-xs max-w-2xl mx-auto space-y-4"
                >
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary/12 text-secondary">
                        <CreditCard className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="text-xl font-serif font-bold text-foreground">
                        {subscriptionItemSearch.trim()
                            ? `No ${pathwayLabel} Plans Match "${subscriptionItemSearch.trim()}"`
                            : `No Published ${pathwayLabel} Subscription Plans Available`}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        {subscriptionItemSearch.trim()
                            ? "Clear your search query or refresh the catalogue to view available backend plans."
                            : `The ${APP_NAME} subscription catalogue returned 0 active published plans for ${pathwayLabel} under the current tenant configuration. Pricing is sourced strictly from the backend and is never fabricated.`}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        {subscriptionItemSearch.trim() && (
                            <button
                                type="button"
                                onClick={() => setSubscriptionItemSearch("")}
                                className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                Clear Search
                            </button>
                        )}
                        <button
                            type="button"
                            data-testid={`${testIdPrefix}-refresh-empty`}
                            onClick={refetch}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#142B4A] hover:bg-[#142B4A]/90 dark:bg-[#0F766E] dark:hover:bg-[#115E59] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
                        >
                            <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            <span>Refresh Catalogue</span>
                        </button>
                        <Link
                            href={`/dashboards/${safeDashboardSlug}`}
                            className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs sm:text-sm font-semibold text-foreground hover:bg-muted transition-colors"
                        >
                            Open {pathwayLabel} Dashboard
                        </Link>
                    </div>
                </div>
            )}

            {/* 4. DYNAMIC BACKEND SUBSCRIPTION CARDS */}
            {!isLoading && !error && visibleItems.length > 0 && (
                <div
                    data-testid={`${testIdPrefix}-grid`}
                    className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch"
                >
                    {visibleItems.map((item) => {
                        const style = item.style;
                        const effectiveAmount = item.amount ?? item.planPrice;
                        const priceLabel = formatSubscriptionAmount(effectiveAmount, item.currency);
                        const { shortLabel: durationShort, badgeLabel: durationBadge } =
                            formatSubscriptionDuration(item.priceDuration, item.duration, item.plan);
                        const parsedFeatures = parseFeatureBullets(item.features);
                        const footerText = style?.footerButtonText?.trim() || "Select Plan & Review Terms";
                        const isHighlighted = Boolean(item.isFeatured || item.cardNumber === 2);

                        return (
                            <article
                                key={item.guidId || item.id}
                                data-testid={`${testIdPrefix}-card-${item.guidId || item.id}`}
                                data-plan-id={item.id}
                                data-plan-guid={item.guidId}
                                className={`relative flex flex-col justify-between rounded-3xl bg-card text-card-foreground p-7 sm:p-8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
                                    isHighlighted
                                        ? "ring-2 ring-secondary shadow-lg"
                                        : "border border-border shadow-sm"
                                }`}
                            >
                                {item.isFeatured && (
                                    <div className="absolute left-6 -top-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-secondary-foreground shadow-xs">
                                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                                        <span>Featured {pathwayLabel} Plan</span>
                                    </div>
                                )}

                                {style?.badgeName && (
                                    <div className="absolute right-6 -top-3.5 z-10 rounded-full bg-[#142B4A] dark:bg-teal-900 border border-teal-400/30 px-3 py-1 text-[11px] font-semibold tracking-wide text-white shadow-xs">
                                        {style.badgeName}
                                    </div>
                                )}

                                <div className="flex-1 flex flex-col">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                        <span className="inline-flex items-center rounded-full bg-secondary/12 px-3 py-1 text-xs font-semibold text-secondary">
                                            {pathwayLabel} Pathway
                                        </span>
                                        <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                                            <Clock className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
                                            <span>{durationBadge}</span>
                                        </span>
                                    </div>

                                    <h3 className="font-serif text-2xl font-bold text-foreground leading-snug">
                                        {item.name}
                                    </h3>

                                    {item.description && (
                                        <p className="mt-2 text-xs sm:text-sm font-medium text-secondary">
                                            {item.description}
                                        </p>
                                    )}

                                    {/* Authoritative Backend Price */}
                                    <div className="mt-5 rounded-2xl bg-muted/60 p-4 border border-border/60">
                                        {priceLabel ? (
                                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                                                <span
                                                    data-testid={`${testIdPrefix}-price-${item.guidId || item.id}`}
                                                    className="font-serif text-4xl font-bold tracking-tight text-foreground"
                                                >
                                                    {priceLabel}
                                                </span>
                                                <span className="text-xs font-semibold text-muted-foreground">
                                                    {(item.currency || "USD").toUpperCase()}{" "}
                                                    {durationShort ?? ""}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-sm font-semibold text-foreground">
                                                Price confirmed at checkout
                                            </span>
                                        )}
                                        {item.plan && (
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Tier: {item.plan}
                                            </p>
                                        )}
                                    </div>

                                    {/* Included Features from Backend Record */}
                                    {parsedFeatures.length > 0 ? (
                                        <ul className="mt-6 space-y-2.5 text-xs sm:text-sm text-foreground/90 flex-1">
                                            {parsedFeatures.map((feat, idx) => (
                                                <li key={`${item.id}-feat-${idx}`} className="flex items-start gap-2.5">
                                                    <CheckCircle2
                                                        className="mt-0.5 h-4 w-4 shrink-0 text-secondary"
                                                        aria-hidden="true"
                                                    />
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-6 text-xs sm:text-sm text-muted-foreground flex-1">
                                            Includes {pathwayLabel} examination practice, clinical rationales, and learner dashboard analytics for the active subscription term.
                                        </p>
                                    )}
                                </div>

                                <div className="mt-8 pt-4 border-t border-border/60">
                                    <button
                                        type="button"
                                        data-testid={`select-plan-${item.guidId || item.id}`}
                                        onClick={() => openTransparentCheckoutReview(item)}
                                        className={`w-full rounded-xl px-5 py-3 text-sm font-semibold shadow-xs transition-colors cursor-pointer ${
                                            isHighlighted
                                                ? "bg-[#0F766E] hover:bg-[#115E59] text-white"
                                                : "bg-[#142B4A] hover:bg-[#142B4A]/90 dark:bg-slate-800 dark:hover:bg-slate-700 text-white"
                                        }`}
                                    >
                                        {footerText}
                                    </button>
                                    <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                                        <ShieldCheck className="h-3.5 w-3.5 text-secondary shrink-0" aria-hidden="true" />
                                        <span>Review commercial, renewal &amp; cancellation terms before payment</span>
                                    </p>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* 11-POINT TRANSPARENT CHECKOUT REVIEW & DISCLOSURE MODAL (PHASE 1 DECISION C PRESERVED) */}
            {reviewItem && (
                <div
                    className="fixed inset-0 z-[10020] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="transparent-checkout-title"
                >
                    <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 bg-[#142B4A] px-6 py-4 text-white">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                                    {APP_NAME} Transparent Checkout Disclosure
                                </p>
                                <h3 id="transparent-checkout-title" className="text-lg font-serif font-bold">
                                    Review Commercial Terms Before Checkout
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeTransparentCheckoutReview}
                                disabled={isSubmitting}
                                aria-label="Close checkout review"
                                className="rounded-lg border border-white/20 px-2.5 py-1 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
                            {!user && (
                                <div className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs text-amber-950 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <span>
                                        <strong>Candidate Sign-In Recommended:</strong> Sign in to link this {pathwayLabel} subscription directly to your {APP_NAME} account.
                                    </span>
                                    <Link
                                        href={`/dashboards/${safeDashboardSlug}/auth/login`}
                                        className="shrink-0 rounded-lg bg-[#142B4A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#142B4A]/90 text-center"
                                    >
                                        Sign In
                                    </Link>
                                </div>
                            )}

                            <div className="rounded-xl border border-secondary/30 bg-secondary/8 p-4">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div>
                                        <span className="text-xs font-semibold uppercase text-muted-foreground">1. Subscription Plan Name</span>
                                        <p className="font-bold text-foreground">{reviewItem.name} ({pathwayLabel})</p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold uppercase text-muted-foreground">3. Price &amp; Currency</span>
                                        <p className="font-bold text-foreground">
                                            {formatSubscriptionAmount(reviewItem.amount ?? reviewItem.planPrice, reviewItem.currency) ?? "Displayed at Provider Checkout"}{" "}
                                            <span className="text-xs font-normal text-muted-foreground">
                                                ({reviewItem.currency || "USD"})
                                            </span>
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold uppercase text-muted-foreground">4. Billing Frequency / Access Term</span>
                                        <p className="font-semibold text-foreground">
                                            {formatSubscriptionDuration(
                                                reviewItem.priceDuration,
                                                reviewItem.duration,
                                                reviewItem.plan
                                            ).badgeLabel}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold uppercase text-muted-foreground">5. Payment Type (Recurring vs. One-Time)</span>
                                        <p className="font-semibold text-foreground">
                                            {reviewItem.type || "Provider-Managed Subscription Term (Auto-Renew Configurable)"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
                                <div>
                                    <p className="font-bold text-foreground">2. Included Features &amp; Entitlements</p>
                                    <p>
                                        Grants active learner entitlement to the <strong>{pathwayLabel}</strong> study pathway ({reviewItem.name}
                                        {reviewItem.description ? ` — ${reviewItem.description}` : ""}), including the {pathwayLabel} practice question bank, detailed clinical rationales, and performance analytics for the duration of the active term.
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">6. Trial Duration &amp; Conversion Terms</p>
                                    <p>
                                        No hidden free trial or automatic trial-to-paid conversion is applied by {APP_NAME}. Your paid access term starts only after payment is authorized on the payment provider checkout screen.
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">7. Renewal Conditions</p>
                                    <p>
                                        Whether a plan auto-renews is governed by the payment provider session and recorded on your subscription record (<code>Auto Renew: Yes / No</code> in <em>My Subscriptions</em>). When auto-renewal is active, the plan renews at the standard plan price at the end of the current validity period unless cancelled before the renewal date.
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">8. Cancellation Procedure</p>
                                    <p>
                                        You may review your active plan, validity dates, and renewal status at any time under <strong>Dashboard → Subscriptions → My Subscriptions</strong> (<code>/dashboards/{safeDashboardSlug}/vista/subscriptions/packages</code>), or request cancellation by contacting <strong>{EMAILS.SUPPORT}</strong> with your Subscription ID.
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">9. Refund Policy &amp; Applicable Conditions</p>
                                    <p>
                                        No charge is made if you cancel or close checkout before completing payment. Post-purchase billing inquiries or refund requests are reviewed by {APP_NAME} Support at <strong>{EMAILS.SUPPORT}</strong>; please include your Subscription ID and payment provider receipt.
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">10. Additional Charges or Limitations</p>
                                    <p>
                                        {APP_NAME} does not add hidden platform fees, deceptive defaults, or preselected paid upgrades. Any applicable local taxes or currency conversion fees are disclosed by the payment provider before you authorize payment. Entitlements are scoped to the selected pathway ({pathwayLabel}).
                                    </p>
                                </div>

                                <div>
                                    <p className="font-bold text-foreground">11. Expiration &amp; Failed Payment Behavior</p>
                                    <p>
                                        When a subscription reaches its <code>Valid Until</code> date without renewal or if a renewal payment fails, the backend transitions your subscription from <code>Active</code>, full exam access reverts to limited preview access, and your saved exam history and analytics remain preserved in your account.
                                    </p>
                                </div>
                            </div>

                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-3.5 text-xs font-medium text-foreground hover:border-secondary">
                                <input
                                    type="checkbox"
                                    checked={termsAccepted}
                                    onChange={(e) => setTermsAccepted(e.target.checked)}
                                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#0F766E]"
                                />
                                <span>
                                    I have reviewed and understand the plan name, included {pathwayLabel} features, price ({formatSubscriptionAmount(reviewItem.amount ?? reviewItem.planPrice, reviewItem.currency) ?? reviewItem.currency ?? "USD"}), billing duration, renewal conditions, cancellation procedure, refund policy, and expiration terms.
                                </span>
                            </label>
                        </div>

                        <div className="flex flex-col-reverse items-center justify-end gap-3 border-t border-border bg-muted/30 px-6 py-4 sm:flex-row">
                            <button
                                type="button"
                                onClick={closeTransparentCheckoutReview}
                                disabled={isSubmitting}
                                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-40 sm:w-auto cursor-pointer"
                            >
                                Cancel — Do Not Proceed
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmSubscribe}
                                disabled={!termsAccepted || isSubmitting}
                                className="w-full rounded-xl bg-[#0F766E] px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto cursor-pointer"
                            >
                                {isSubmitting ? "Initiating Authoritative Checkout…" : "Proceed to Authoritative Checkout"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
