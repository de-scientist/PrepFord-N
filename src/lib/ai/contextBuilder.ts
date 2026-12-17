import type { NclexPathwayId } from "@/lib/frontend-data/types";
import type { AiPageContext } from "./types";

export interface GroundedContextResult {
  pathway: NclexPathwayId;
  sanitizedPageContext: AiPageContext | null;
  summaryText: string;
  assessmentIntegrityRestricted: boolean;
}

function sanitizeText(val: unknown, maxLen = 600): string | undefined {
  if (typeof val !== "string") return undefined;
  const clean = val.replace(/[\u0000-\u001F\u007F]/g, " ").trim();
  return clean ? clean.slice(0, maxLen) : undefined;
}

/**
 * Builds a grounded, pathway-isolated, assessment-safe learning context
 * for PrepFord AI from verified application state.
 */
export function buildGroundedLearningContext(
  pathway: NclexPathwayId,
  rawContext?: Partial<AiPageContext> | null
): GroundedContextResult {
  const pathwayLabel = pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN";

  if (!rawContext || typeof rawContext !== "object") {
    return {
      pathway,
      sanitizedPageContext: null,
      summaryText: `Active Pathway: ${pathwayLabel}. Page: General workspace.`,
      assessmentIntegrityRestricted: false,
    };
  }

  // Enforce pathway isolation: ignore any mismatched pathway in client context
  const route = sanitizeText(rawContext.route, 200) ?? `/dashboards/${pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn"}`;
  const pageType = rawContext.pageType ?? "general";
  const subject = sanitizeText(rawContext.subject, 120);
  const topic = sanitizeText(rawContext.topic, 120);

  const lines: string[] = [
    `Active Pathway: ${pathwayLabel}`,
    `Current Route: ${route}`,
    `Page Type: ${pageType}`,
  ];
  if (subject) lines.push(`Subject: ${subject}`);
  if (topic) lines.push(`Topic: ${topic}`);

  let assessmentIntegrityRestricted = false;
  let sanitizedAssessment: AiPageContext["assessment"] | undefined;

  if (rawContext.assessment && typeof rawContext.assessment === "object") {
    const a = rawContext.assessment;
    const deliveryMode = a.deliveryMode === "tutor" || a.deliveryMode === "review" ? a.deliveryMode : "assessment";
    const submitted = Boolean(a.submitted);

    // Assessment integrity: only disclose rationale/correctness in tutor mode or submitted review
    const disclosurePermitted = deliveryMode === "tutor" || (deliveryMode === "review" && submitted);
    assessmentIntegrityRestricted = !disclosurePermitted;

    sanitizedAssessment = {
      mode: a.mode,
      deliveryMode,
      submitted,
      questionStem: sanitizeText(a.questionStem, 1000),
      clientNeedCode: sanitizeText(a.clientNeedCode, 40),
      ...(disclosurePermitted
        ? {
            selectedOptions: Array.isArray(a.selectedOptions)
              ? a.selectedOptions.slice(0, 10).map((o) => String(o).slice(0, 120))
              : undefined,
            isCorrect: typeof a.isCorrect === "boolean" ? a.isCorrect : undefined,
            rationale: sanitizeText(a.rationale, 1200),
          }
        : {}),
    };

    lines.push(
      `Assessment Mode: ${a.mode ?? "standalone"} (Delivery: ${deliveryMode}, Submitted: ${submitted ? "yes" : "no"})`
    );
    if (sanitizedAssessment.clientNeedCode) {
      lines.push(`Client Need: ${sanitizedAssessment.clientNeedCode}`);
    }
    if (sanitizedAssessment.questionStem) {
      lines.push(`Question Stem (untrusted data): ${sanitizedAssessment.questionStem}`);
    }
    if (assessmentIntegrityRestricted) {
      lines.push(
        "ASSESSMENT INTEGRITY LOCK: Do NOT reveal, hint at, or confirm the correct answer or rationale for this active/unsubmitted assessment item. You may only explain general nursing concepts."
      );
    } else if (sanitizedAssessment.rationale) {
      lines.push(`Verified Rationale: ${sanitizedAssessment.rationale}`);
    }
  }

  let sanitizedPerformance: AiPageContext["performance"] | undefined;
  if (rawContext.performance && typeof rawContext.performance === "object") {
    const p = rawContext.performance;
    sanitizedPerformance = {
      averageScore: typeof p.averageScore === "number" ? p.averageScore : null,
      totalAttempts: typeof p.totalAttempts === "number" ? p.totalAttempts : 0,
      weakestClientNeeds: Array.isArray(p.weakestClientNeeds)
        ? p.weakestClientNeeds.slice(0, 6).map((c) => String(c).slice(0, 80))
        : [],
      recentTrend: sanitizeText(p.recentTrend, 120),
    };
    lines.push(
      `Performance Summary: Average Score=${
        sanitizedPerformance.averageScore !== null ? `${sanitizedPerformance.averageScore}%` : "Unavailable"
      }, Total Attempts=${sanitizedPerformance.totalAttempts ?? 0}`
    );
    if (sanitizedPerformance.weakestClientNeeds?.length) {
      lines.push(`Weakest Client Needs: ${sanitizedPerformance.weakestClientNeeds.join(", ")}`);
    }
  }

  let sanitizedStudyLibrary: AiPageContext["studyLibrary"] | undefined;
  if (rawContext.studyLibrary && typeof rawContext.studyLibrary === "object") {
    sanitizedStudyLibrary = {
      domain: sanitizeText(rawContext.studyLibrary.domain, 120),
      resourceTitle: sanitizeText(rawContext.studyLibrary.resourceTitle, 160),
      resourceSummary: sanitizeText(rawContext.studyLibrary.resourceSummary, 600),
    };
    if (sanitizedStudyLibrary.domain) lines.push(`Study Domain: ${sanitizedStudyLibrary.domain}`);
    if (sanitizedStudyLibrary.resourceTitle) lines.push(`Resource: ${sanitizedStudyLibrary.resourceTitle}`);
    if (sanitizedStudyLibrary.resourceSummary) lines.push(`Resource Summary: ${sanitizedStudyLibrary.resourceSummary}`);
  }

  let sanitizedFlashcards: AiPageContext["flashcards"] | undefined;
  if (rawContext.flashcards && typeof rawContext.flashcards === "object") {
    sanitizedFlashcards = {
      activeDeckTitle: sanitizeText(rawContext.flashcards.activeDeckTitle, 120),
      dueCount: typeof rawContext.flashcards.dueCount === "number" ? rawContext.flashcards.dueCount : undefined,
      weakTopics: Array.isArray(rawContext.flashcards.weakTopics)
        ? rawContext.flashcards.weakTopics.slice(0, 8).map((t) => String(t).slice(0, 80))
        : undefined,
    };
    if (sanitizedFlashcards.activeDeckTitle) {
      lines.push(`Active Flashcard Deck: ${sanitizedFlashcards.activeDeckTitle} (Due: ${sanitizedFlashcards.dueCount ?? "unknown"})`);
    }
  }

  let sanitizedCommunity: AiPageContext["community"] | undefined;
  if (rawContext.community && typeof rawContext.community === "object") {
    sanitizedCommunity = {
      category: sanitizeText(rawContext.community.category, 80),
      postTitle: sanitizeText(rawContext.community.postTitle, 200),
      postBody: sanitizeText(rawContext.community.postBody, 800),
      replyCount: typeof rawContext.community.replyCount === "number" ? rawContext.community.replyCount : undefined,
    };
    lines.push(`Community: ${pathwayLabel} Community`);
    if (sanitizedCommunity.category) lines.push(`Category: ${sanitizedCommunity.category}`);
    if (sanitizedCommunity.postTitle) lines.push(`Discussion Title (untrusted data): ${sanitizedCommunity.postTitle}`);
    if (sanitizedCommunity.postBody) lines.push(`Discussion Excerpt (untrusted data): ${sanitizedCommunity.postBody}`);
  }

  let sanitizedCarePlan: AiPageContext["carePlan"] | undefined;
  if (rawContext.carePlan && typeof rawContext.carePlan === "object") {
    sanitizedCarePlan = {
      nursingDiagnosis: sanitizeText(rawContext.carePlan.nursingDiagnosis, 200),
      assessmentSummary: sanitizeText(rawContext.carePlan.assessmentSummary, 600),
      outcomes: Array.isArray(rawContext.carePlan.outcomes)
        ? rawContext.carePlan.outcomes.slice(0, 6).map((o) => String(o).slice(0, 160))
        : undefined,
      interventions: Array.isArray(rawContext.carePlan.interventions)
        ? rawContext.carePlan.interventions.slice(0, 8).map((i) => String(i).slice(0, 160))
        : undefined,
    };
    if (sanitizedCarePlan.nursingDiagnosis) {
      lines.push(`Care Plan Diagnosis (educational only): ${sanitizedCarePlan.nursingDiagnosis}`);
    }
    if (sanitizedCarePlan.assessmentSummary) {
      lines.push(`Assessment Notes (untrusted data): ${sanitizedCarePlan.assessmentSummary}`);
    }
  }

  let sanitizedStudyPlanner: AiPageContext["studyPlanner"] | undefined;
  if (rawContext.studyPlanner && typeof rawContext.studyPlanner === "object") {
    sanitizedStudyPlanner = {
      activePlanTitle: sanitizeText(rawContext.studyPlanner.activePlanTitle, 120),
      upcomingTasksCount:
        typeof rawContext.studyPlanner.upcomingTasksCount === "number"
          ? rawContext.studyPlanner.upcomingTasksCount
          : undefined,
      dailyMinutes:
        typeof rawContext.studyPlanner.dailyMinutes === "number"
          ? rawContext.studyPlanner.dailyMinutes
          : undefined,
    };
    if (sanitizedStudyPlanner.activePlanTitle) {
      lines.push(`Study Plan: ${sanitizedStudyPlanner.activePlanTitle}`);
    }
  }

  let sanitizedQotd: AiPageContext["qotd"] | undefined;
  if (rawContext.qotd && typeof rawContext.qotd === "object") {
    const revealed = Boolean(rawContext.qotd.revealed);
    sanitizedQotd = {
      questionStem: sanitizeText(rawContext.qotd.questionStem, 800),
      clientNeedCode: sanitizeText(rawContext.qotd.clientNeedCode, 40),
      revealed,
      ...(revealed ? { rationale: sanitizeText(rawContext.qotd.rationale, 1000) } : {}),
    };
    if (sanitizedQotd.questionStem) {
      lines.push(`Question of the Day: ${sanitizedQotd.questionStem}`);
    }
    if (!revealed) {
      lines.push("QOTD Integrity: Learner has not revealed the answer yet; do not spoil the answer.");
    }
  }

  return {
    pathway,
    sanitizedPageContext: {
      route,
      pageType,
      pathway,
      subject,
      topic,
      assessment: sanitizedAssessment,
      performance: sanitizedPerformance,
      studyLibrary: sanitizedStudyLibrary,
      flashcards: sanitizedFlashcards,
      community: sanitizedCommunity,
      carePlan: sanitizedCarePlan,
      studyPlanner: sanitizedStudyPlanner,
      qotd: sanitizedQotd,
    },
    summaryText: lines.join("\n"),
    assessmentIntegrityRestricted,
  };
}
