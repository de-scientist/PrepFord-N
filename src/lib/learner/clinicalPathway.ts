import type { NclexPathway } from "@/lib/auth/learnerAuthorization";
import { NCLEX_CONFIGS } from "@/lib/config/nclexProgramIdentity";
import type { StrataExamResultItem } from "@/lib/hooks/nexus/strata/assessment/results/relative/useRelativeStrataAssessmentResults";

export interface ClinicalJudgmentStep {
  step: string;
  title: string;
  description: string;
}

export interface ClientNeedDefinition {
  code: string;
  name: string;
  ncsbnWeight: string;
  clinicalFocus: string;
  matchKeywords: string[];
}

export interface ClinicalPathwayProfile {
  pathway: NclexPathway;
  displayName: string;
  shortLabel: string;
  dashboardSlug: "nclex-rn" | "nclex-pn";
  licensureTitle: string;
  scopeSummary: string;
  frameworkName: string;
  accentGradient: string;
  badgeClasses: string;
  judgmentSteps: ClinicalJudgmentStep[];
  clientNeeds: ClientNeedDefinition[];
}

export const RN_CLIENT_NEEDS: ClientNeedDefinition[] = [
  {
    code: "MOC",
    name: "Management of Care",
    ncsbnWeight: "15–21%",
    clinicalFocus: "Prioritization, delegation, informed consent, case management & legal ethics",
    matchKeywords: ["management of care", "delegation", "priorit", "leadership", "ethics", "legal", "advocacy"],
  },
  {
    code: "SIC",
    name: "Safety and Infection Control",
    ncsbnWeight: "10–16%",
    clinicalFocus: "Surgical asepsis, isolation precautions, error prevention & emergency response",
    matchKeywords: ["safety", "infection", "asepsis", "isolation", "precaution", "hazard", "emergency"],
  },
  {
    code: "HPM",
    name: "Health Promotion and Maintenance",
    ncsbnWeight: "6–12%",
    clinicalFocus: "Maternal-newborn care, lifespan development, screening & disease prevention",
    matchKeywords: ["health promotion", "maternal", "obstetric", "newborn", "pediatric", "development", "screening", "ante", "postpartum"],
  },
  {
    code: "PSI",
    name: "Psychosocial Integrity",
    ncsbnWeight: "6–12%",
    clinicalFocus: "Mental health concepts, therapeutic communication, crisis intervention & coping",
    matchKeywords: ["psychosocial", "mental", "psychiatric", "therapeutic communication", "coping", "crisis", "abuse", "grief"],
  },
  {
    code: "BCC",
    name: "Basic Care and Comfort",
    ncsbnWeight: "6–12%",
    clinicalFocus: "Mobility, nutrition, elimination, rest & non-pharmacological comfort measures",
    matchKeywords: ["basic care", "comfort", "nutrition", "mobility", "hygiene", "elimination", "sleep", "palliative"],
  },
  {
    code: "PHA",
    name: "Pharmacological and Parenteral Therapies",
    ncsbnWeight: "13–19%",
    clinicalFocus: "High-alert IV medication titration, central lines, blood products & toxicity monitoring",
    matchKeywords: ["pharmacolog", "parenteral", "medication", "drug", "dosage", "iv ", "infusion", "blood product", "toxicity"],
  },
  {
    code: "RRP",
    name: "Reduction of Risk Potential",
    ncsbnWeight: "9–15%",
    clinicalFocus: "Diagnostic testing, vital sign trends, lab interpretation & complication prevention",
    matchKeywords: ["risk potential", "diagnostic", "lab", "vital", "monitoring", "procedure", "preop", "postop"],
  },
  {
    code: "PPT",
    name: "Physiological Adaptation",
    ncsbnWeight: "11–17%",
    clinicalFocus: "Hemodynamics, acute emergencies, medical-surgical shock, ABGs & telemetry",
    matchKeywords: ["physiological", "adaptation", "cardio", "respirat", "neuro", "renal", "endocrine", "med-surg", "medical-surgical", "shock", "fluid", "electrolyte", "acid-base"],
  },
];

export const PN_CLIENT_NEEDS: ClientNeedDefinition[] = [
  {
    code: "COC",
    name: "Coordinated Care",
    ncsbnWeight: "18–24%",
    clinicalFocus: "Client advocacy, reporting clinical deviations & collaborating with supervising RN/MD",
    matchKeywords: ["coordinated care", "coordinat", "collaboration", "delegat", "advocacy", "ethics", "legal", "report"],
  },
  {
    code: "SIC",
    name: "Safety and Infection Control",
    ncsbnWeight: "10–16%",
    clinicalFocus: "Medical asepsis, sterile dressing protocols, standard precautions & safe environment",
    matchKeywords: ["safety", "infection", "asepsis", "sterile", "precaution", "hazard", "fall"],
  },
  {
    code: "HPM",
    name: "Health Promotion and Maintenance",
    ncsbnWeight: "6–12%",
    clinicalFocus: "Routine newborn care, immunization schedules, wellness & aging process",
    matchKeywords: ["health promotion", "maternal", "newborn", "immunization", "pediatric", "aging", "development", "screening"],
  },
  {
    code: "PSI",
    name: "Psychosocial Integrity",
    ncsbnWeight: "9–15%",
    clinicalFocus: "Coping support, behavioral health observations & therapeutic presence",
    matchKeywords: ["psychosocial", "mental", "psychiatric", "therapeutic", "coping", "behavioral", "grief", "crisis"],
  },
  {
    code: "BCC",
    name: "Basic Care and Comfort",
    ncsbnWeight: "7–13%",
    clinicalFocus: "Personal hygiene, skin integrity, enteral feedings, comfort & assisted mobility",
    matchKeywords: ["basic care", "comfort", "hygiene", "skin", "enteral", "nutrition", "mobility", "elimination"],
  },
  {
    code: "PHT",
    name: "Pharmacological Therapies",
    ncsbnWeight: "10–16%",
    clinicalFocus: "Medication rights, oral/IM/subcutaneous administration, side effects & safe dosage",
    matchKeywords: ["pharmacolog", "medication", "drug", "dosage", "oral", "subcutaneous", "adverse", "side effect"],
  },
  {
    code: "RRP",
    name: "Reduction of Risk Potential",
    ncsbnWeight: "9–15%",
    clinicalFocus: "Focused vital sign measurements, specimen collection & bedside lab checks",
    matchKeywords: ["risk potential", "vital", "specimen", "diagnostic", "lab", "bedside", "monitoring"],
  },
  {
    code: "PPA",
    name: "Physiological Adaptation",
    ncsbnWeight: "7–13%",
    clinicalFocus: "Postoperative monitoring, wound/drainage care & prompt escalation of acute changes",
    matchKeywords: ["physiological", "adaptation", "cardio", "respirat", "neuro", "renal", "endocrine", "med-surg", "postop", "fluid", "electrolyte"],
  },
];

export const CLINICAL_PATHWAY_PROFILES: Record<NclexPathway, ClinicalPathwayProfile> = {
  NCLEX_RN: {
    pathway: "NCLEX_RN",
    displayName: "NCLEX-RN",
    shortLabel: "RN Licensure Track",
    dashboardSlug: "nclex-rn",
    licensureTitle: "Registered Nurse (RN)",
    scopeSummary:
      "Clinical judgment, prioritization, delegation, IV/parenteral pharmacology, and complex physiological adaptation.",
    frameworkName: "NCSBN Clinical Judgment Measurement Model (NCJMM)",
    accentGradient: "from-[#142B4A] via-[#1E3D68] to-[#0F766E]",
    badgeClasses: "bg-sky-100 text-[#142B4A] border-sky-300",
    judgmentSteps: [
      { step: "1", title: "Recognize Cues", description: "Identify relevant clinical & vital sign trends" },
      { step: "2", title: "Analyze Cues", description: "Connect cues to acute pathophysiology" },
      { step: "3", title: "Prioritize Hypotheses", description: "Rank urgent threats via ABCs & Maslow" },
      { step: "4", title: "Generate Solutions", description: "Define safe evidence-based nursing goals" },
      { step: "5", title: "Take Action", description: "Execute priority interventions & IV titration" },
      { step: "6", title: "Evaluate Outcomes", description: "Assess therapeutic response & adjust care" },
    ],
    clientNeeds: RN_CLIENT_NEEDS,
  },
  NCLEX_PN: {
    pathway: "NCLEX_PN",
    displayName: "NCLEX-PN",
    shortLabel: "PN / VN Licensure Track",
    dashboardSlug: "nclex-pn",
    licensureTitle: "Practical / Vocational Nurse (LPN / LVN)",
    scopeSummary:
      "Focused data collection, coordinated care, safe medication administration, bedside comfort, and timely escalation to RN/MD.",
    frameworkName: "PN Clinical Judgment & Safe Practice Cycle",
    accentGradient: "from-[#142B4A] via-[#115E59] to-[#0F766E]",
    badgeClasses: "bg-teal-100 text-teal-800 border-teal-300",
    judgmentSteps: [
      { step: "1", title: "Focused Data Collection", description: "Collect vital signs, physical findings & baseline trends" },
      { step: "2", title: "Critical Cue Escalation", description: "Report sudden deviations promptly to supervising RN/MD" },
      { step: "3", title: "Safe Interventions", description: "Execute oral/IM meds, sterile dressings & bedside care" },
      { step: "4", title: "Bedside Monitoring", description: "Observe client response, maintain comfort & document data" },
    ],
    clientNeeds: PN_CLIENT_NEEDS,
  },
};

export interface ClientNeedPerformance {
  code: string;
  name: string;
  ncsbnWeight: string;
  clinicalFocus: string;
  /** null when no real attempts map to this category — strictly distinct from 0% */
  averageScore: number | null;
  attempts: number;
  status: "unassessed" | "needs_focus" | "developing" | "proficient";
}

export interface ReadinessAssessment {
  status: "unavailable" | "building" | "borderline" | "high_readiness";
  label: string;
  /** null when unavailable (0 attempts) — never fabricated */
  averageScore: number | null;
  passRate: number | null;
  attemptsCount: number;
  basisNote: string;
}

export interface TrendDataPoint {
  dateLabel: string;
  isoDate: string;
  score: number;
  passMark: number;
  examTitle: string;
}

export interface StudyRecommendationItem {
  id: string;
  title: string;
  reason: string;
  priority: "high" | "medium";
  subjectName?: string;
  score: number;
  attempts: number;
}

/**
 * Maps real pathway-scoped exam results to the authoritative RN or PN Client-Needs categories.
 * Categories with no matching results return averageScore: null ("unassessed"), never fabricated 0%.
 */
export function computeClientNeedsBreakdown(
  pathway: NclexPathway,
  results: StrataExamResultItem[]
): ClientNeedPerformance[] {
  const definitions = CLINICAL_PATHWAY_PROFILES[pathway].clientNeeds;

  const buckets = new Map<string, { total: number; count: number }>();
  for (const def of definitions) {
    buckets.set(def.code, { total: 0, count: 0 });
  }

  for (const r of results) {
    if (typeof r.percentageScore !== "number" || Number.isNaN(r.percentageScore)) {
      continue;
    }
    const haystack = [
      r.subjectName,
      r.courseName,
      r.title,
      r.assessmentName,
      r.topicName,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (!haystack) continue;

    for (const def of definitions) {
      if (def.matchKeywords.some((kw) => haystack.includes(kw))) {
        const entry = buckets.get(def.code)!;
        entry.total += r.percentageScore;
        entry.count += 1;
        break;
      }
    }
  }

  return definitions.map((def) => {
    const bucket = buckets.get(def.code)!;
    if (bucket.count === 0) {
      return {
        code: def.code,
        name: def.name,
        ncsbnWeight: def.ncsbnWeight,
        clinicalFocus: def.clinicalFocus,
        averageScore: null,
        attempts: 0,
        status: "unassessed",
      };
    }

    const avg = Math.round(bucket.total / bucket.count);
    const status: ClientNeedPerformance["status"] =
      avg >= 75 ? "proficient" : avg >= 60 ? "developing" : "needs_focus";

    return {
      code: def.code,
      name: def.name,
      ncsbnWeight: def.ncsbnWeight,
      clinicalFocus: def.clinicalFocus,
      averageScore: avg,
      attempts: bucket.count,
      status,
    };
  });
}

/**
 * Computes an honest readiness summary strictly from real pathway-scoped exam results.
 * Never fabricates scores when no results exist (returns status: "unavailable", averageScore: null).
 * Explicitly notes that this indicator reflects observed practice-exam average rather than CAT logit theta.
 */
export function computeReadinessAssessment(
  pathway: NclexPathway,
  results: StrataExamResultItem[]
): ReadinessAssessment {
  const scoredResults = results.filter(
    (r) => typeof r.percentageScore === "number" && !Number.isNaN(r.percentageScore)
  );

  if (scoredResults.length === 0) {
    return {
      status: "unavailable",
      label: "No Readiness Data Yet",
      averageScore: null,
      passRate: null,
      attemptsCount: 0,
      basisNote: `Complete at least one ${NCLEX_CONFIGS[pathway].name} practice exam to generate an observed readiness indicator.`,
    };
  }

  const avg = Math.round(
    scoredResults.reduce((sum, r) => sum + (r.percentageScore ?? 0), 0) /
      scoredResults.length
  );
  const passedCount = scoredResults.filter((r) => r.passed === true).length;
  const passRate = Math.round((passedCount / scoredResults.length) * 100);

  if (avg >= 75 && scoredResults.length >= 2) {
    return {
      status: "high_readiness",
      label: "On Track (Observed Average)",
      averageScore: avg,
      passRate,
      attemptsCount: scoredResults.length,
      basisNote: `Derived from ${scoredResults.length} completed ${NCLEX_CONFIGS[pathway].name} exam attempt(s). Backend CAT logit readiness scoring is not yet enabled.`,
    };
  }

  if (avg >= 60) {
    return {
      status: "borderline",
      label: "Borderline — Keep Building",
      averageScore: avg,
      passRate,
      attemptsCount: scoredResults.length,
      basisNote: `Derived from ${scoredResults.length} completed ${NCLEX_CONFIGS[pathway].name} exam attempt(s). Target 75%+ consistently across Client Needs.`,
    };
  }

  return {
    status: "building",
    label: "Foundational Review Needed",
    averageScore: avg,
    passRate,
    attemptsCount: scoredResults.length,
    basisNote: `Derived from ${scoredResults.length} completed ${NCLEX_CONFIGS[pathway].name} exam attempt(s). Focus on weak subjects and clinical study guides.`,
  };
}

/**
 * Builds chronologically ordered performance trend points from real exam results.
 */
export function buildPerformanceTrend(
  results: StrataExamResultItem[]
): TrendDataPoint[] {
  return results
    .filter(
      (r) =>
        typeof r.percentageScore === "number" &&
        !Number.isNaN(r.percentageScore) &&
        Boolean(r.attemptedAt ?? r.createdAt)
    )
    .map((r) => {
      const rawDate = (r.attemptedAt ?? r.createdAt)!;
      const d = new Date(rawDate);
      const validDate = !Number.isNaN(d.getTime());
      return {
        timestamp: validDate ? d.getTime() : 0,
        dateLabel: validDate
          ? d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
          : "—",
        isoDate: rawDate,
        score: Math.round(r.percentageScore ?? 0),
        passMark: typeof r.passMark === "number" && r.passMark > 0 ? r.passMark : 75,
        examTitle: r.title ?? r.assessmentName ?? "Practice Exam",
      };
    })
    .filter((p) => p.timestamp > 0)
    .sort((a, b) => a.timestamp - b.timestamp)
    .map(({ dateLabel, isoDate, score, passMark, examTitle }) => ({
      dateLabel,
      isoDate,
      score,
      passMark,
      examTitle,
    }));
}

/**
 * Derives actionable study recommendations strictly from real weak-area subject performance.
 * Returns an empty array when no real performance data exists (never fabricates recommendations).
 */
export function buildStudyRecommendations(
  subjectBreakdown: { name: string; score: number; attempts: number }[]
): StudyRecommendationItem[] {
  if (!subjectBreakdown || subjectBreakdown.length === 0) return [];

  const weakest = [...subjectBreakdown]
    .filter((s) => s.score < 75)
    .sort((a, b) => a.score - b.score)
    .slice(0, 4);

  return weakest.map((s) => ({
    id: `rec-${s.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: `Review ${s.name}`,
    reason:
      s.score < 60
        ? `Observed average is ${s.score}% across ${s.attempts} attempt${s.attempts === 1 ? "" : "s"} — prioritize targeted practice and study guides.`
        : `Observed average is ${s.score}% across ${s.attempts} attempt${s.attempts === 1 ? "" : "s"} — reinforce core concepts to pass the 75% benchmark.`,
    priority: s.score < 60 ? "high" : "medium",
    subjectName: s.name,
    score: s.score,
    attempts: s.attempts,
  }));
}
