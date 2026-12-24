/**
 * PrepFord Assessment Mode Compatibility & Normalization
 *
 * Centralizes mode definitions, normalization, and eligibility rules for:
 * - StandAlone Practice
 * - Readiness Assessment Test (RAT)
 * - Computer Adaptive Test (CAT)
 * - Strata / Generic Examinations
 */

export type CanonicalAssessmentMode = "Exam" | "Tutor" | "Review";
export type AssessmentKind = "standalone" | "rat" | "cat" | "generic";

export interface ModeDescriptor {
  mode: CanonicalAssessmentMode;
  label: string;
  queryValue: "Exam" | "Tutor" | "Review";
  shortDescription: string;
  available: boolean;
  unavailableReason?: string;
}

/**
 * Normalizes any incoming mode query string into one of the three canonical modes
 * while preserving backward compatibility with legacy "Practice" and "assessment" labels.
 */
export function normalizeAssessmentMode(rawMode?: string | null): CanonicalAssessmentMode {
  const normalized = (rawMode ?? "").trim().toLowerCase();
  if (normalized === "review") return "Review";
  if (normalized === "tutor" || normalized === "practice") return "Tutor";
  return "Exam";
}

/**
 * Returns the supported modes and availability reasons for a given assessment kind.
 * Review Mode is never unlocked before an eligible completed attempt exists.
 */
export function getSupportedModesForAssessment(options: {
  kind: AssessmentKind;
  hasCompletedAttempt?: boolean;
}): ModeDescriptor[] {
  const hasAttempt = Boolean(options.hasCompletedAttempt);

  if (options.kind === "rat") {
    return [
      {
        mode: "Exam",
        label: "Exam Mode",
        queryValue: "Exam",
        shortDescription: "Timed readiness simulation with answers and rationales revealed after submission.",
        available: true,
      },
      {
        mode: "Tutor",
        label: "Tutor Mode",
        queryValue: "Tutor",
        shortDescription: "Guided feedback is disabled during Readiness Assessments to preserve readiness validity.",
        available: false,
        unavailableReason: "RAT requires formal Exam Mode to compute an unbiased readiness tier.",
      },
      {
        mode: "Review",
        label: "Review Mode",
        queryValue: "Review",
        shortDescription: "Inspect your submitted answers, correct keys, and clinical rationales.",
        available: hasAttempt,
        unavailableReason: hasAttempt
          ? undefined
          : "Complete at least one RAT attempt before entering Review Mode.",
      },
    ];
  }

  if (options.kind === "cat") {
    return [
      {
        mode: "Exam",
        label: "Exam Mode",
        queryValue: "Exam",
        shortDescription: "Forward-only adaptive delivery matching licensure exam pacing.",
        available: true,
      },
      {
        mode: "Tutor",
        label: "Tutor Mode",
        queryValue: "Tutor",
        shortDescription: "Immediate answer reveal is disabled during adaptive CAT sessions.",
        available: false,
        unavailableReason: "CAT uses forward-only adaptive difficulty calibration without mid-exam hints.",
      },
      {
        mode: "Review",
        label: "Review Mode",
        queryValue: "Review",
        shortDescription: "Review completed adaptive items, difficulty progression, and rationales.",
        available: hasAttempt,
        unavailableReason: hasAttempt
          ? undefined
          : "Complete a CAT attempt before entering Review Mode.",
      },
    ];
  }

  // StandAlone & Generic Strata Exams support Tutor + Exam, and Review once attempted
  return [
    {
      mode: "Tutor",
      label: "Tutor Mode",
      queryValue: "Tutor",
      shortDescription: "Guided practice with immediate rationales and clinical takeaways.",
      available: true,
    },
    {
      mode: "Exam",
      label: "Exam Mode",
      queryValue: "Exam",
      shortDescription: "Timed exam conditions with rationales withheld until submission.",
      available: true,
    },
    {
      mode: "Review",
      label: "Review Mode",
      queryValue: "Review",
      shortDescription: "Review your saved answers, correct options, and rationales without a countdown.",
      available: hasAttempt,
      unavailableReason: hasAttempt
        ? undefined
        : "Complete an attempt first to unlock post-assessment Review Mode.",
    },
  ];
}
