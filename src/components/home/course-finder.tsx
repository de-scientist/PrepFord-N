"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  useDistinctDominionSubscriptionItems,
  type DominionItem,
} from "@/lib/hooks/nexus/subscription/items/distinct/useDistinctDominionSubscriptionItems";
import {
  formatSubscriptionAmount,
  formatSubscriptionDuration,
} from "@/app/(web)/pages/subscription/item/SubscriptionItem";

interface QuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

const questions: QuizQuestion[] = [
  {
    id: "pathway",
    question: "Which licensure examination are you targeting?",
    options: [
      { id: "rn", label: "NCLEX-RN (Registered Nurse)" },
      { id: "pn", label: "NCLEX-PN (Practical / Vocational Nurse)" },
    ],
  },
  {
    id: "timeline",
    question: "What is your target exam timeline?",
    options: [
      { id: "1", label: "Within 30 days (Focused short-term review)" },
      { id: "3", label: "1 to 3 months (Structured study schedule)" },
      { id: "6", label: "3 to 6 months (Comprehensive multi-month prep)" },
    ],
  },
  {
    id: "support",
    question: "What style of study support helps you most?",
    options: [
      { id: "readiness", label: "Timed readiness assessments & Client Needs domain scoring" },
      { id: "rationales", label: "In-depth clinical rationales for every question" },
      { id: "ngn", label: "Unfolding NGN case studies & clinical decision-making" },
    ],
  },
  {
    id: "focus",
    question: "Which subject area requires the greatest focus?",
    options: [
      { id: "pharma", label: "Pharmacology & Parenteral Therapies" },
      { id: "mgmt", label: "Management of Care & Safety" },
      { id: "physio", label: "Physiological Adaptation & Reduction of Risk" },
      { id: "psycho", label: "Psychosocial Integrity & Coping" },
    ],
  },
];

function selectBestBackendPlan(items: DominionItem[], timelineMonths: string): DominionItem | null {
  if (items.length === 0) return null;
  const targetDays = timelineMonths === "1" ? 30 : timelineMonths === "3" ? 90 : 180;
  let best = items[0];
  let bestDiff = Number.POSITIVE_INFINITY;

  for (const item of items) {
    const mins = Number(item.priceDuration ?? 0);
    const days = mins > 0 ? mins / (60 * 24) : 90;
    const diff = Math.abs(days - targetDays);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = item;
    }
  }
  return best;
}

function QuizBackendResult({
  pathway,
  timeline,
  onReset,
}: {
  pathway: "rn" | "pn";
  timeline: string;
  onReset: () => void;
}) {
  const parentName = pathway === "pn" ? "NCLEX_PN" : "NCLEX_RN";
  const pathwayLabel = pathway === "pn" ? "NCLEX-PN" : "NCLEX-RN";
  const pathwayHref = pathway === "pn" ? "/nclex-pn" : "/nclex-rn";
  const plansAnchor = pathway === "pn" ? "/nclex-pn#pn-study-plans" : "/nclex-rn#rn-study-plans";

  const { filteredSubscriptionItems, isLoading, error, refetch } =
    useDistinctDominionSubscriptionItems({
      parentTableName: "program",
      parentName,
      page: 1,
      perPage: 20,
      sortDirection: "asc",
    });

  const matchedPlan = React.useMemo(
    () => selectBestBackendPlan(filteredSubscriptionItems, timeline),
    [filteredSubscriptionItems, timeline]
  );

  const priceDisplay = matchedPlan
    ? formatSubscriptionAmount(matchedPlan.amount ?? matchedPlan.planPrice, matchedPlan.currency)
    : null;
  const durationDisplay = matchedPlan
    ? formatSubscriptionDuration(matchedPlan.priceDuration, matchedPlan.duration, matchedPlan.plan)
        .badgeLabel
    : null;

  return (
    <section id="course-finder" className="pt-20 pb-24 px-4 lg:pt-28 lg:pb-28 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="text-center lg:max-w-2xl lg:mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Pathway Recommendation
          </p>
          <h2 className="mt-3 text-3xl font-serif font-bold tracking-tight text-foreground sm:text-4xl">
            Your Recommended {pathwayLabel} Study Path
          </h2>

          <Card className="mt-8 ring-2 ring-secondary/50 bg-card shadow-md text-left">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <Badge className="bg-secondary text-secondary-foreground font-semibold text-xs">
                  {pathwayLabel} Pathway
                </Badge>
                {matchedPlan && priceDisplay && (
                  <span className="text-xl font-serif font-bold text-foreground">
                    {priceDisplay}{" "}
                    {durationDisplay && (
                      <span className="text-xs font-sans text-muted-foreground font-normal">
                        ({durationDisplay})
                      </span>
                    )}
                  </span>
                )}
              </div>

              {isLoading ? (
                <CardTitle className="text-lg font-serif text-foreground">
                  Checking live {pathwayLabel} subscription plans…
                </CardTitle>
              ) : error ? (
                <CardTitle className="text-lg font-serif text-foreground flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500 shrink-0" />
                  <span>Unable to Retrieve Live Plan Pricing</span>
                </CardTitle>
              ) : matchedPlan ? (
                <>
                  <CardTitle className="text-xl font-serif text-foreground">
                    {matchedPlan.name}
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                    {matchedPlan.description ||
                      `Matched from the live ${pathwayLabel} backend catalogue for your target study timeline.`}
                  </CardDescription>
                </>
              ) : (
                <>
                  <CardTitle className="text-xl font-serif text-foreground">
                    {pathwayLabel} Licensure Preparation Pathway
                  </CardTitle>
                  <CardDescription className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1">
                    No active published subscription items were returned by the backend for {pathwayLabel} right now. Explore the {pathwayLabel} dashboard and live catalogue below.
                  </CardDescription>
                </>
              )}
            </CardHeader>

            <CardContent className="pt-0 space-y-3">
              {error ? (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-200">
                  <span>{error}</span>
                  <Button type="button" size="sm" variant="outline" onClick={refetch}>
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl bg-muted/60 p-3.5 text-xs space-y-1.5 text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" />
                    <span>Backend-enforced {pathwayLabel} practice exams &amp; question rationales</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-secondary shrink-0" />
                    <span>Transparent 11-point commercial disclosure before checkout</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                <Button asChild size="lg" className="w-full sm:flex-1 bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold shadow-sm">
                  <Link href={plansAnchor} className="flex items-center justify-center gap-2">
                    <span>{matchedPlan ? `Review ${matchedPlan.name}` : `View ${pathwayLabel} Plans`}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                  <Link href={pathwayHref}>Explore {pathwayLabel}</Link>
                </Button>
              </div>
            </CardContent>

            <CardFooter className="pt-2 flex items-center justify-between">
              <Link href="/subscriptions" className="text-xs text-secondary hover:underline font-medium">
                View full backend subscription catalogue →
              </Link>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retake quiz</span>
              </button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </section>
  );
}

export function CourseFinderQuiz() {
  const [currentStep, setCurrentStep] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [completed, setCompleted] = React.useState(false);

  const isLastStep = currentStep === questions.length - 1;
  const progress = ((currentStep + 1) / questions.length) * 100;

  const handleSelectOption = (optionId: string) => {
    const q = questions[currentStep];
    setAnswers((prev) => ({ ...prev, [q.id]: optionId }));
  };

  const handleNext = () => {
    const q = questions[currentStep];
    if (!answers[q.id]) return;
    if (isLastStep) {
      setCompleted(true);
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const goBack = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleReset = () => {
    setAnswers({});
    setCurrentStep(0);
    setCompleted(false);
  };

  if (completed) {
    const pathway = answers.pathway === "pn" ? "pn" : "rn";
    const timeline = answers.timeline || "3";
    return <QuizBackendResult pathway={pathway} timeline={timeline} onReset={handleReset} />;
  }

  const q = questions[currentStep];

  return (
    <section id="course-finder" className="pt-20 pb-24 px-4 lg:pt-28 lg:pb-28 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="text-center lg:max-w-2xl lg:mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            Pathway Recommendation
          </p>
          <h2 className="mt-3 text-3xl font-serif font-bold tracking-tight text-foreground sm:text-4xl">
            Find the Right NCLEX Preparation Path
          </h2>
          <p className="mt-4 text-muted-foreground max-w-lg mx-auto text-sm sm:text-base leading-relaxed">
            Answer 4 quick questions about your licensure target and timeline to match with live backend study options.
          </p>
        </div>

        <div className="mt-10 flex justify-center">
          <div className="w-full max-w-md">
            <div className="w-full rounded-full h-2 mb-3 bg-muted overflow-hidden">
              <div
                className="h-2 bg-secondary rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground text-center font-medium">
              Question {currentStep + 1} of {questions.length}
            </p>
          </div>
        </div>

        <Card className="mt-6 max-w-md mx-auto bg-card shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base sm:text-lg font-serif text-foreground">
              {q.question}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2.5">
            {q.options.map((o) => {
              const isSelected = answers[q.id] === o.id;
              return (
                <Button
                  key={o.id}
                  type="button"
                  variant={isSelected ? "secondary" : "outline"}
                  className={`w-full justify-between text-left h-auto py-3 px-3.5 transition-all ${
                    isSelected ? "font-semibold" : "text-foreground"
                  }`}
                  onClick={() => handleSelectOption(o.id)}
                >
                  <span className="text-xs sm:text-sm">{o.label}</span>
                  {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />}
                </Button>
              );
            })}
          </CardContent>
          <CardFooter className="pt-4 flex justify-between">
            {currentStep > 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={goBack} className="text-xs">
                Back
              </Button>
            ) : (
              <div />
            )}
            <Button
              type="button"
              size="sm"
              disabled={!answers[q.id]}
              onClick={handleNext}
              className="bg-[#142B4A] dark:bg-[#0F766E] text-white text-xs font-semibold"
            >
              {isLastStep ? "View Recommendation" : "Next Question →"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
