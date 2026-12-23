/**
 * Backend-authoritative Free Access entitlement & 10-question allowance helpers.
 *
 * Product model (QuizNurse precedent):
 * - Unsubscribed learners can discover all subjects and exams in their pathway.
 * - Unsubscribed learners on non-public assessments are capped at 10 free questions
 *   under backend-authorized Free Access, never exceeding FREE_ACCESS_QUESTION_LIMIT.
 * - Subscribed learners (backend-confirmed active, paid, within validity window)
 *   receive full assessment access.
 * - Frontend never fabricates entitlements or resets exhausted allowances.
 */

export const FREE_ACCESS_QUESTION_LIMIT = 10;

export type FreeAccessStatus =
  | "full_access"
  | "subscription_loading"
  | "free_access_active"
  | "free_access_exhausted"
  | "empty_exam";

export type FreeAccessPathway = "NCLEX_RN" | "NCLEX_PN";

export interface ClientFreeAllowanceState {
  pathway: FreeAccessPathway;
  learnerKey: string;
  limit: number;
  used: number;
  remaining: number;
  exhausted: boolean;
  recordedQuestionKeys: string[];
  updatedAt: string;
}

export interface BackendFreeAllowance {
  limit: number;
  used: number | null;
  remaining: number | null;
  exhausted: boolean;
  scope: string | null;
}

export interface FreeAccessEvaluation {
  status: FreeAccessStatus;
  effectiveLimit: number;
  remainingQuestions: number | null;
  usedQuestions: number | null;
  isFreeAccessMode: boolean;
  canAttemptQuestions: boolean;
}

/**
 * Extracts backend-provided Free Access allowance metadata if present on an
 * exam session or user payload. Returns null when the backend does not supply
 * explicit allowance tracking fields.
 */
export function extractBackendFreeAllowance(payload: unknown): BackendFreeAllowance | null {
  if (!payload || typeof payload !== "object") return null;
  const obj = payload as Record<string, unknown>;
  const nested =
    (obj.freeAllowance && typeof obj.freeAllowance === "object"
      ? (obj.freeAllowance as Record<string, unknown>)
      : null) ??
    (obj.freeAccess && typeof obj.freeAccess === "object"
      ? (obj.freeAccess as Record<string, unknown>)
      : null);

  const source = nested ?? obj;

  const rawLimit = source.freeQuestionsLimit ?? source.limit;
  const rawUsed = source.freeQuestionsUsed ?? source.used;
  const rawRemaining = source.freeQuestionsRemaining ?? source.remaining;
  const rawExhausted = source.freeAccessExhausted ?? source.exhausted;
  const rawScope = source.freeAllowanceScope ?? source.scope;

  const hasAnyField =
    rawLimit !== undefined ||
    rawUsed !== undefined ||
    rawRemaining !== undefined ||
    rawExhausted !== undefined;

  if (!hasAnyField) return null;

  const limit =
    typeof rawLimit === "number" && Number.isFinite(rawLimit) && rawLimit >= 0
      ? Math.min(FREE_ACCESS_QUESTION_LIMIT, Math.floor(rawLimit))
      : FREE_ACCESS_QUESTION_LIMIT;

  const used =
    typeof rawUsed === "number" && Number.isFinite(rawUsed) && rawUsed >= 0
      ? Math.floor(rawUsed)
      : null;

  const remaining =
    typeof rawRemaining === "number" && Number.isFinite(rawRemaining) && rawRemaining >= 0
      ? Math.min(limit, Math.floor(rawRemaining))
      : used !== null
        ? Math.max(0, limit - used)
        : null;

  const exhausted =
    rawExhausted === true || (remaining !== null && remaining <= 0);

  return {
    limit,
    used,
    remaining,
    exhausted,
    scope: typeof rawScope === "string" && rawScope.trim() ? rawScope.trim() : null,
  };
}

/**
 * Caps a question list for unsubscribed learners at FREE_ACCESS_QUESTION_LIMIT (10),
 * or at the backend-reported remaining allowance if smaller.
 */
export function capFreeAccessQuestions<T>(
  questions: T[],
  hasFullAccess: boolean,
  isPublicAccess: boolean,
  backendAllowance?: BackendFreeAllowance | null,
  alreadyAnsweredInExamCount = 0
): T[] {
  if (hasFullAccess || isPublicAccess) return questions;
  const answeredInExam = Math.max(0, Math.floor(alreadyAnsweredInExamCount));
  if (backendAllowance?.exhausted && answeredInExam === 0) return [];

  const maxAllowed =
    backendAllowance?.remaining !== null && backendAllowance?.remaining !== undefined
      ? Math.min(FREE_ACCESS_QUESTION_LIMIT, Math.max(0, backendAllowance.remaining + answeredInExam))
      : FREE_ACCESS_QUESTION_LIMIT;

  return questions.slice(0, maxAllowed);
}

/**
 * Evaluates the learner's effective Free Access vs Full Access state for an exam.
 * Distinguishes subscription loading, full access, active free access,
 * exhausted free allowance, and genuinely empty backend exams.
 */
export function evaluateFreeAccessExamState(params: {
  isPublicAccess: boolean;
  hasFullAccess: boolean;
  subscriptionLoading?: boolean;
  rawQuestionCount: number;
  restrictedQuestionCount: number;
  backendAllowance?: BackendFreeAllowance | null;
  alreadyAnsweredInExamCount?: number;
}): FreeAccessEvaluation {
  const {
    isPublicAccess,
    hasFullAccess,
    subscriptionLoading = false,
    rawQuestionCount,
    restrictedQuestionCount,
    backendAllowance,
    alreadyAnsweredInExamCount = 0,
  } = params;

  if (isPublicAccess || hasFullAccess) {
    if (rawQuestionCount <= 0) {
      return {
        status: "empty_exam",
        effectiveLimit: 0,
        remainingQuestions: null,
        usedQuestions: null,
        isFreeAccessMode: false,
        canAttemptQuestions: false,
      };
    }
    return {
      status: "full_access",
      effectiveLimit: rawQuestionCount,
      remainingQuestions: null,
      usedQuestions: null,
      isFreeAccessMode: false,
      canAttemptQuestions: true,
    };
  }

  if (subscriptionLoading) {
    return {
      status: "subscription_loading",
      effectiveLimit: rawQuestionCount,
      remainingQuestions: null,
      usedQuestions: null,
      isFreeAccessMode: false,
      canAttemptQuestions: rawQuestionCount > 0,
    };
  }

  const effectiveLimit = backendAllowance?.limit ?? FREE_ACCESS_QUESTION_LIMIT;
  const answeredInExam = Math.max(0, Math.floor(alreadyAnsweredInExamCount));
  const allowanceExhausted =
    (backendAllowance?.exhausted === true ||
      (backendAllowance?.remaining !== null &&
        backendAllowance?.remaining !== undefined &&
        backendAllowance.remaining <= 0)) &&
    answeredInExam === 0;

  if (allowanceExhausted) {
    return {
      status: "free_access_exhausted",
      effectiveLimit,
      remainingQuestions: 0,
      usedQuestions: backendAllowance?.used ?? effectiveLimit,
      isFreeAccessMode: true,
      canAttemptQuestions: false,
    };
  }

  if (rawQuestionCount <= 0) {
    return {
      status: "empty_exam",
      effectiveLimit,
      remainingQuestions: backendAllowance?.remaining ?? effectiveLimit,
      usedQuestions: backendAllowance?.used ?? 0,
      isFreeAccessMode: true,
      canAttemptQuestions: false,
    };
  }

  if (restrictedQuestionCount <= 0) {
    return {
      status: "free_access_exhausted",
      effectiveLimit,
      remainingQuestions: 0,
      usedQuestions: backendAllowance?.used ?? effectiveLimit,
      isFreeAccessMode: true,
      canAttemptQuestions: false,
    };
  }

  const remainingQuestions =
    backendAllowance?.remaining !== null && backendAllowance?.remaining !== undefined
      ? Math.min(restrictedQuestionCount, backendAllowance.remaining)
      : restrictedQuestionCount;

  return {
    status: "free_access_active",
    effectiveLimit,
    remainingQuestions,
    usedQuestions: backendAllowance?.used ?? null,
    isFreeAccessMode: true,
    canAttemptQuestions: remainingQuestions > 0 || answeredInExam > 0,
  };
}

const FREE_ACCESS_STORAGE_PREFIX = "prepford_free_access_v1";

export function normalizeLearnerKey(
  user?: { guidId?: string | null; id?: number | string | null; email?: string | null } | null
): string {
  const guid = typeof user?.guidId === "string" ? user.guidId.trim() : "";
  if (guid) return guid.toLowerCase();
  if (user?.id !== undefined && user?.id !== null && String(user.id).trim() !== "") {
    return `id_${String(user.id).trim()}`;
  }
  const email = typeof user?.email === "string" ? user.email.trim().toLowerCase() : "";
  if (email) return `email_${email}`;
  return "guest";
}

export function getFreeAccessStorageKey(
  pathway: FreeAccessPathway,
  learnerKey: string
): string {
  return `${FREE_ACCESS_STORAGE_PREFIX}:${pathway}:${learnerKey || "guest"}`;
}

export function getFreeAccessSubscriptionHref(pathway: FreeAccessPathway): string {
  const slug = pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
  return `/dashboards/${slug}/vista/subscriptions/items`;
}

function emptyClientAllowance(
  pathway: FreeAccessPathway,
  learnerKey: string
): ClientFreeAllowanceState {
  return {
    pathway,
    learnerKey,
    limit: FREE_ACCESS_QUESTION_LIMIT,
    used: 0,
    remaining: FREE_ACCESS_QUESTION_LIMIT,
    exhausted: false,
    recordedQuestionKeys: [],
    updatedAt: new Date(0).toISOString(),
  };
}

/**
 * Reads the pathway-and-learner-scoped client Free Access counter from localStorage.
 * Client storage is a frontend UX boundary only and is not cross-device authoritative.
 */
export function readClientFreeAllowance(
  pathway: FreeAccessPathway,
  learnerKey: string
): ClientFreeAllowanceState {
  const fallback = emptyClientAllowance(pathway, learnerKey);
  if (typeof window === "undefined" || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(getFreeAccessStorageKey(pathway, learnerKey));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ClientFreeAllowanceState>;
    const keys = Array.isArray(parsed.recordedQuestionKeys)
      ? Array.from(new Set(parsed.recordedQuestionKeys.filter((k): k is string => typeof k === "string" && k.length > 0)))
      : [];
    const usedFromKeys = keys.length;
    const rawUsed =
      typeof parsed.used === "number" && Number.isFinite(parsed.used) && parsed.used >= 0
        ? Math.floor(parsed.used)
        : 0;
    const used = Math.min(FREE_ACCESS_QUESTION_LIMIT, Math.max(usedFromKeys, rawUsed));
    const remaining = Math.max(0, FREE_ACCESS_QUESTION_LIMIT - used);
    return {
      pathway,
      learnerKey,
      limit: FREE_ACCESS_QUESTION_LIMIT,
      used,
      remaining,
      exhausted: remaining <= 0,
      recordedQuestionKeys: keys,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : fallback.updatedAt,
    };
  } catch {
    return fallback;
  }
}

/**
 * Idempotently records a question attempt/submission against the learner's
 * pathway-scoped 10-question Free Access allowance. Repeated calls for the
 * same questionKey (or component rerenders) do not double-count.
 */
export function recordFreeAccessQuestionAttempt(
  pathway: FreeAccessPathway,
  learnerKey: string,
  questionKey: string
): ClientFreeAllowanceState {
  const current = readClientFreeAllowance(pathway, learnerKey);
  const cleanKey = questionKey.trim();
  if (!cleanKey) return current;
  if (current.recordedQuestionKeys.includes(cleanKey)) {
    return current;
  }
  if (current.exhausted) {
    return current;
  }
  const nextKeys = [...current.recordedQuestionKeys, cleanKey];
  const nextUsed = Math.min(FREE_ACCESS_QUESTION_LIMIT, Math.max(current.used + 1, nextKeys.length));
  const nextRemaining = Math.max(0, FREE_ACCESS_QUESTION_LIMIT - nextUsed);
  const nextState: ClientFreeAllowanceState = {
    pathway,
    learnerKey,
    limit: FREE_ACCESS_QUESTION_LIMIT,
    used: nextUsed,
    remaining: nextRemaining,
    exhausted: nextRemaining <= 0,
    recordedQuestionKeys: nextKeys,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(
        getFreeAccessStorageKey(pathway, learnerKey),
        JSON.stringify(nextState)
      );
    } catch {
      // Ignore storage quota/private mode errors gracefully
    }
  }
  return nextState;
}

/**
 * Reconciles backend-provided allowance (authoritative when present) with
 * the frontend-persisted pathway allowance when the backend does not supply one.
 */
export function reconcileFreeAllowance(
  backendAllowance: BackendFreeAllowance | null | undefined,
  clientAllowance: ClientFreeAllowanceState | null | undefined
): BackendFreeAllowance | null {
  if (backendAllowance) return backendAllowance;
  if (!clientAllowance) return null;
  return {
    limit: clientAllowance.limit,
    used: clientAllowance.used,
    remaining: clientAllowance.remaining,
    exhausted: clientAllowance.exhausted,
    scope: `client:${clientAllowance.pathway}`,
  };
}
