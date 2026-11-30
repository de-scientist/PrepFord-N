"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StepSlide {
  id: string;
  stepNumber: string;
  title: string;
  description: string;
  bulletPoints: string[];
  imageSrc: string;
  imageAlt: string;
  badge: string;
}

const LEARNING_STEPS: StepSlide[] = [
  {
    id: "step-1",
    stepNumber: "Step 01",
    title: "Clinical Scenario & Unfolding EHR Data",
    description:
      "Every Next Generation NCLEX question immerses you in a real clinical scenario. Review progressive nurses' notes, vital sign flowsheets, and diagnostic laboratory values formatted exactly like clinical electronic health records.",
    bulletPoints: [
      "Authentic multi-tabbed electronic health record interface",
      "Dynamic vital sign trend charts and laboratory reference ranges",
      "Realistic unfolding client cues across multiple clinical shifts",
    ],
    imageSrc: "/images/illustrations/prepford-ehr-unfolding-case.png",
    imageAlt: "Candidate reviewing Next Generation NCLEX electronic health record scenario",
    badge: "1. Recognize Cues",
  },
  {
    id: "step-2",
    stepNumber: "Step 02",
    title: "Active Clinical Decision Making",
    description:
      "Move beyond simple memorization. Test your cognitive operations through Extended Multiple Response, Dropdown Cloze, Drag-and-Drop Matrix, and Highlight items that mirror the NCSBN test plan.",
    bulletPoints: [
      "All approved NCSBN Next Gen item formats supported",
      "Prioritization of acute vs chronic clinical manifestations",
      "Realistic testing interface with strike-through and highlight tools",
    ],
    imageSrc: "/images/illustrations/prepford-clinical-decision-making.png",
    imageAlt: "NCLEX exam simulation screen displaying clinical response options",
    badge: "2. Generate Solutions",
  },
  {
    id: "step-3",
    stepNumber: "Step 03",
    title: "In-Depth Pathophysiologic Rationales",
    description:
      "Understand why the correct answer saves the client and why alternate choices are unsafe. Every item provides full rationale breakdowns, clinical pearls, and high-yield pharmacological warnings.",
    bulletPoints: [
      "Detailed explanations for correct choices and all distractors",
      "Integrated pathophysiology diagrams and clinical mechanisms",
      "Key clinical takeaways highlighting common exam pitfalls",
    ],
    imageSrc: "/images/illustrations/prepford-pathophysiology-rationales.png",
    imageAlt: "Nurse candidate studying detailed clinical rationale and pharmacology guide",
    badge: "3. Evaluate Outcomes",
  },
  {
    id: "step-4",
    stepNumber: "Step 04",
    title: "Actionable Readiness Analytics",
    description:
      "Receive objective performance metrics mapped directly to the NCSBN Client Need categories. Monitor your clinical judgment readiness signals to guide targeted remediation before test day.",
    bulletPoints: [
      "Breakdowns by Safe and Effective Care, Physiological Integrity, and more",
      "Time per question pacing analytics and historical accuracy trends",
      "Objective readiness indicators based on practice exam performance",
    ],
    imageSrc: "/images/illustrations/prepford-readiness-analytics.png",
    imageAlt: "Candidate performance dashboard displaying readiness signals and topic proficiency",
    badge: "4. Readiness Insights",
  },
];

export function QuestionLearningShowcase() {
  const [activeStep, setActiveStep] = React.useState(0);

  const handlePrev = () => {
    setActiveStep((prev) => (prev === 0 ? LEARNING_STEPS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveStep((prev) => (prev + 1) % LEARNING_STEPS.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") handlePrev();
    if (e.key === "ArrowRight") handleNext();
  };

  const currentStep = LEARNING_STEPS[activeStep];

  return (
    <section className="py-20 px-4 sm:px-6 lg:py-28 lg:px-8 bg-slate-100/60 dark:bg-slate-900/40">
      <div className="mx-auto max-w-7xl">
        {/* Section Header */}
        <div className="text-center lg:max-w-3xl lg:mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
            The PrepFord Learning Method
          </p>
          <h2 className="mt-3 text-3xl font-serif font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Practice NCLEX-Style Questions. Understand the Why.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
            PrepFord is designed to build clinical reasoning through step-by-step rationales, authentic EHR data tabs, and comprehensive pathophysiologic explanations.
          </p>
        </div>

        {/* Step Selector Pills */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-2 max-w-3xl mx-auto" role="tablist">
          {LEARNING_STEPS.map((step, idx) => (
            <button
              key={step.id}
              role="tab"
              aria-selected={activeStep === idx}
              onClick={() => setActiveStep(idx)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                activeStep === idx
                  ? "bg-[#0F766E] text-white shadow-sm"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {step.badge}
            </button>
          ))}
        </div>

        {/* Showcase Interactive Carousel Box */}
        <div
          className="mt-8 rounded-3xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#0F766E]/50"
          tabIndex={0}
          role="region"
          aria-label="Question Learning Carousel"
          onKeyDown={handleKeyDown}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[480px]">
            {/* Left Content Column */}
            <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs font-bold text-[#0F766E] uppercase tracking-widest">
                    {currentStep.stepNumber}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous step"
                      className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next step"
                      className="h-8 w-8 rounded-full border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white">
                  {currentStep.title}
                </h3>
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {currentStep.description}
                </p>

                <ul className="mt-6 space-y-3">
                  {currentStep.bulletPoints.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 flex items-center gap-4">
                <Button asChild className="bg-[#142B4A] hover:bg-[#142B4A]/90 text-white rounded-xl">
                  <Link href="/nclex-rn">
                    Experience NCLEX-RN
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-xl border-slate-300 dark:border-slate-700">
                  <Link href="/nclex-pn">
                    Explore NCLEX-PN
                  </Link>
                </Button>
              </div>
            </div>

            {/* Right Image Display */}
            <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-full bg-slate-100 dark:bg-slate-800 border-t lg:border-t-0 lg:border-l border-slate-200/80 dark:border-slate-800 overflow-hidden">
              <Image
                src={currentStep.imageSrc}
                alt={currentStep.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 600px"
                className="object-cover object-top p-4 sm:p-8 transition-transform duration-500"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
