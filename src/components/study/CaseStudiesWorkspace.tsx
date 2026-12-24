"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Activity, CheckCircle2, ClipboardList, Sparkles } from "lucide-react";
import { CLINICAL_PATHWAY_PROFILES } from "@/lib/learner/clinicalPathway";
import { pathwayFromSlug } from "@/lib/frontend-data/service";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import { PrepFordPageHeader } from "@/components/learner/PrepFordDesignSystem";

interface ClinicalCaseItem {
  id: string;
  title: string;
  clientProfile: string;
  vitals: string[];
  history: string;
  steps: {
    stepTitle: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    rationale: string;
  }[];
}

const RN_CASES: ClinicalCaseItem[] = [
  {
    id: "case-rn-sepsis",
    title: "Unfolding Sepsis & Hypoperfusion Case",
    clientProfile: "68-year-old admitted from ED with fever, dysuria, and acute confusion",
    vitals: ["Temp 39.1°C", "HR 118 bpm", "BP 84/50 mmHg", "RR 26/min", "SpO2 91% on RA", "Lactate 4.2 mmol/L"],
    history: "History of benign prostatic hyperplasia and type 2 diabetes mellitus. Urine output 15 mL over the last hour.",
    steps: [
      {
        stepTitle: "Step 1: Recognize Cues",
        prompt: "Which finding requires the MOST immediate clinical attention?",
        options: [
          "History of benign prostatic hyperplasia",
          "BP 84/50 mmHg with serum lactate 4.2 mmol/L and oliguria",
          "Mildly elevated respiratory rate of 26/min",
          "Confirmed diagnosis of type 2 diabetes",
        ],
        correctIndex: 1,
        rationale: "Hypotension (MAP < 65 mmHg), elevated lactate (> 2 mmol/L), and oliguria indicate septic shock with tissue hypoperfusion.",
      },
      {
        stepTitle: "Step 2: Take Action",
        prompt: "After obtaining blood cultures, which intervention should the RN implement FIRST?",
        options: [
          "Administer broad-spectrum IV antibiotics and 30 mL/kg crystalloid bolus",
          "Wait 4 hours for urine culture sensitivity results",
          "Administer oral acetaminophen and reassess in 2 hours",
          "Restrict IV fluids to prevent pulmonary congestion",
        ],
        correctIndex: 0,
        rationale: "Surviving Sepsis guidelines prioritize early broad-spectrum IV antimicrobials (after cultures) and rapid 30 mL/kg crystalloid resuscitation for hypotension/lactate >= 4.",
      },
    ],
  },
];

const PN_CASES: ClinicalCaseItem[] = [
  {
    id: "case-pn-postop",
    title: "Postoperative Hip Arthroplasty Care Case",
    clientProfile: "74-year-old 1 day post right total hip arthroplasty",
    vitals: ["Temp 37.2°C", "HR 86 bpm", "BP 126/78 mmHg", "RR 18/min", "SpO2 96% on 2L NC", "Pain 4/10"],
    history: "Receiving enoxaparin 40 mg subcutaneously daily for DVT prophylaxis. Abductor pillow in place.",
    steps: [
      {
        stepTitle: "Step 1: Collect Data",
        prompt: "Which assessment finding by the LPN/LVN should be reported to the RN immediately?",
        options: [
          "Client reports mild incisional soreness of 4/10",
          "Right foot is cool, pale, with absent dorsalis pedis pulse and new calf swelling",
          "Client requests assistance to use the fracture bedpan",
          "Small amount of serosanguinous drainage on the dressing",
        ],
        correctIndex: 1,
        rationale: "A cool, pale extremity with absent distal pulse and calf swelling signals acute neurovascular compromise or DVT/arterial occlusion requiring immediate RN/provider escalation.",
      },
      {
        stepTitle: "Step 2: Reinforce Safe Mobility",
        prompt: "Which transfer instruction should the LPN/LVN reinforce to prevent hip dislocation?",
        options: [
          "Cross the legs at the ankles while sitting in the chair",
          "Flex the right hip past 90 degrees when putting on shoes",
          "Keep the operative leg abducted and avoid flexing the hip beyond 90 degrees",
          "Pivot sharply on the operative right leg during standing transfers",
        ],
        correctIndex: 2,
        rationale: "Maintaining hip abduction and avoiding > 90° hip flexion or internal rotation prevents prosthetic dislocation.",
      },
    ],
  },
];

export function CaseStudiesWorkspace({
  pathwaySlug,
}: {
  pathwaySlug: PathwaySlug;
}) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const profile = CLINICAL_PATHWAY_PROFILES[pathway];
  const base = `/dashboards/${pathwaySlug}`;
  const cases = pathway === "NCLEX_PN" ? PN_CASES : RN_CASES;

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedSteps, setRevealedSteps] = useState<Record<string, boolean>>({});

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <PrepFordPageHeader
        eyebrow={`${profile.shortLabel} · ${profile.frameworkName}`}
        title={`${profile.displayName} Clinical Case Studies`}
        description="Practice unfolding clinical scenarios structured around your pathway's clinical judgment scope. For full multi-item backend case exams, launch from the Assessments catalog."
        breadcrumbs={[
          { label: "Dashboard", href: base },
          { label: "Study Library", href: `${base}/vista/study/hub` },
          { label: "Case Studies" },
        ]}
        actions={
          <Link
            href={`${base}/vista/assessment/exams/distinct/overview`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#193B42]"
          >
            Browse Live Case Exams
          </Link>
        }
      />

      {cases.map((c) => (
        <article
          key={c.id}
          className="space-y-5 rounded-3xl border border-[#D6E9E3] bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0A6265] dark:text-teal-300">
                <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                Unfolding Vignette
              </span>
              <h2 className="mt-1 text-lg font-extrabold text-[#193B42] dark:text-white">
                {c.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">{c.clientProfile}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-[#F1F6F4]/70 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#193B42] dark:text-white">
                <Activity className="h-3.5 w-3.5 text-[#0A6265]" aria-hidden="true" />
                Vital Signs Exhibit
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.vitals.map((v) => (
                  <span
                    key={v}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#193B42] shadow-2xs dark:bg-slate-900 dark:text-slate-200"
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-xs font-bold text-[#193B42] dark:text-white">Clinical History</p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {c.history}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {c.steps.map((step, sIdx) => {
              const stepKey = `${c.id}-${sIdx}`;
              const chosen = selectedAnswers[stepKey];
              const isRevealed = Boolean(revealedSteps[stepKey]);

              return (
                <div
                  key={stepKey}
                  className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0A6265] dark:text-teal-300">
                    {step.stepTitle}
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-[#193B42] dark:text-white">
                    {step.prompt}
                  </p>
                  <div className="mt-3 space-y-2">
                    {step.options.map((opt, oIdx) => {
                      const isSelected = chosen === oIdx;
                      const isRight = isRevealed && oIdx === step.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isRevealed}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [stepKey]: oIdx }))
                          }
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                            isRight
                              ? "border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100"
                              : isSelected
                                ? "border-[#0A6265] bg-[#F1F6F4] text-[#193B42] dark:border-teal-400 dark:bg-teal-950/40 dark:text-white"
                                : "border-slate-200 bg-white text-slate-700 hover:border-[#0A6265]/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          }`}
                        >
                          <span>{opt}</span>
                          {isRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                  {!isRevealed ? (
                    <button
                      type="button"
                      disabled={chosen === undefined}
                      onClick={() =>
                        setRevealedSteps((prev) => ({ ...prev, [stepKey]: true }))
                      }
                      className="mt-3 rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] disabled:opacity-50 cursor-pointer"
                    >
                      Check Step
                    </button>
                  ) : (
                    <div className="mt-3 rounded-xl bg-[#F5EDE2]/70 p-3 text-xs text-[#193B42] dark:bg-amber-950/30 dark:text-amber-100">
                      <span className="inline-flex items-center gap-1 font-bold text-[#8A5A1E] dark:text-amber-300">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Clinical Rationale:
                      </span>{" "}
                      {step.rationale}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}
