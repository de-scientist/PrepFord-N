import { validateSataSelectionCount } from "@/lib/utils/exams/examContract";

/**
 * Fields that must NEVER be accepted from client answer/lifecycle upsert requests,
 * whether at the top level or nested inside objects/arrays.
 * Correctness, scoring, and user identity are strictly server-authoritative.
 */
export const FORBIDDEN_CLIENT_UPSERT_FIELDS = new Set<string>([
  "isCorrect",
  "score",
  "scoreWeight",
  "totalScore",
  "percentage",
  "passed",
  "isPassed",
  "correctCount",
  "allowPartialCredit",
  "validationRules",
  "userId",
  "userGuidId",
  "learnerId",
]);

const FORBIDDEN_CLIENT_UPSERT_FIELDS_LOWER = new Set<string>([
  ...Array.from(FORBIDDEN_CLIENT_UPSERT_FIELDS).map((k) => k.toLowerCase()),
  "is_correct",
  "score_weight",
  "total_score",
  "is_passed",
  "correct_count",
  "allow_partial_credit",
  "validation_rules",
  "user_id",
  "user_guid_id",
  "learner_id",
  "rawscore",
  "raw_score",
  "scaledscore",
  "scaled_score",
  "serverscore",
  "server_score",
  "gradedby",
  "graded_by",
  "pointsearned",
  "points_earned",
  "maxpoints",
  "max_points",
  "theta",
  "abilityestimate",
  "ability_estimate",
  "readinesstier",
  "readiness_tier",
]);

/**
 * Protected answer-key and scoring fields that must be stripped from unauthorized
 * question, section, and exam delivery payloads.
 */
const PROTECTED_QUESTION_SCALAR_FIELDS = new Set<string>([
  "correctOptionIds",
  "correctAnswer",
  "correctAnswers",
  "isCorrect",
  "scoreWeight",
  "totalScore",
  "correctCount",
  "rationale",
  "clinicalTakeaway",
  "explanation",
  "answerExplanation",
  "hint",
  "explanationImage",
  "allowPartialCredit",
  "validationRules",
  "correctOrder",
  "correctHotspot",
  "correctHighlight",
  "openEndedAnswer",
]);

const PROTECTED_OPTION_FIELDS = new Set<string>([
  "explanation",
  "isCorrect",
  "scoreWeight",
  "correctAnswer",
  "rationale",
]);

const PROTECTED_CELL_FIELDS = new Set<string>([
  "isCorrect",
  "scoreWeight",
  "explanation",
  "correctAnswer",
  "rationale",
]);

const PROTECTED_EXAM_META_FIELDS = new Set<string>([
  "totalScore",
  "correctCount",
  "scoreWeight",
  "percentage",
  "passed",
  "isPassed",
]);

/**
 * Authoritative mapping from submissionType to expected actionGroup.
 * Must stay synchronized with examService.ts.
 */
export const SUBMISSION_TYPE_TO_GROUP: Record<string, string> = {
  // Answers
  ActionSingleChoice: "ExamAnswers",
  ActionMultipleSelect: "ExamAnswers",
  ActionTrueFalse: "ExamAnswers",
  ActionNumericResponse: "ExamAnswers",
  ActionMatching: "ExamAnswers",
  ActionOrderingNumber: "ExamAnswers",
  ActionOrderingItem: "ExamAnswers",
  ActionOrderingDragDrop: "ExamAnswers",
  ActionDynamicImage: "ExamAnswers",
  ActionMultipleImage: "ExamAnswers",
  ActionBlankSelect: "ExamAnswers",
  ActionBlankFill: "ExamAnswers",
  ActionHotspot: "ExamAnswers",
  ActionOpenEnded: "ExamAnswers",
  ActionHighLight: "ExamAnswers",
  ActionAudioBased: "ExamAnswers",
  ActionVideoBased: "ExamAnswers",
  ActionMatrixSingleChoice: "ExamAnswers",
  ActionMatrixMultipleSelect: "ExamAnswers",

  // Answers — case-based
  ActionCaseBasedSingleChoice: "ExamAnswers",
  ActionCaseBasedMultipleSelect: "ExamAnswers",
  ActionCaseBasedTrueFalse: "ExamAnswers",
  ActionCaseBasedNumericResponse: "ExamAnswers",
  ActionCaseBasedMatching: "ExamAnswers",
  ActionCaseBasedOrderingNumber: "ExamAnswers",
  ActionCaseBasedOrderingItem: "ExamAnswers",
  ActionCaseBasedOrderingDragDrop: "ExamAnswers",
  ActionCaseBasedDynamicImage: "ExamAnswers",
  ActionCaseBasedMultipleImage: "ExamAnswers",
  ActionCaseBasedBlankSelect: "ExamAnswers",
  ActionCaseBasedBlankFill: "ExamAnswers",
  ActionCaseBasedHotspot: "ExamAnswers",
  ActionCaseBasedOpenEnded: "ExamAnswers",
  ActionCaseBasedMatrixSingleChoice: "ExamAnswers",
  ActionCaseBasedMatrixMultipleSelect: "ExamAnswers",
  ActionCaseBasedHighLight: "ExamAnswers",
  ActionCaseBasedAudioBased: "ExamAnswers",
  ActionCaseBasedVideoBased: "ExamAnswers",

  // Exam Tools
  ActionExamFlag: "ExamActions",
  ActionExamBookmark: "ExamActions",
  ActionExamStar: "ExamActions",
  ActionExamPin: "ExamActions",
  ActionExamFeedback: "ExamActions",

  // Question Tools
  ActionQuestionFlag: "QuestionActions",
  ActionQuestionBookmark: "QuestionActions",
  ActionQuestionStar: "QuestionActions",
  ActionQuestionPin: "QuestionActions",
  ActionQuestionFeedback: "QuestionActions",

  // Lifecycle
  ActionExamDuration: "ExamLifecycle",
  ActionExamTerminate: "ExamLifecycle",
  ActionExamPause: "ExamLifecycle",
  ActionExamResume: "ExamLifecycle",
  ActionExamSubmit: "ExamLifecycle",

  // Preferences
  ActionExamLayout: "ExamPreferences",
  ActionExamTheme: "ExamPreferences",
  ActionExamMode: "ExamPreferences",
  ActionExamStatus: "ExamPreferences",
};

const SATA_SUBMISSION_TYPES = new Set<string>([
  "ActionMultipleSelect",
  "ActionCaseBasedMultipleSelect",
]);

const SUBMITTED_EXAM_STATUSES = new Set<string>([
  "submitted",
  "completed",
  "graded",
]);

const NON_SUBMITTED_OR_DISQUALIFIED_STATUSES = new Set<string>([
  "inprogress",
  "in_progress",
  "in progress",
  "paused",
  "started",
  "pending",
  "draft",
  "expired",
  "failed",
  "abandoned",
  "cancelled",
  "canceled",
  "voided",
  "invalid",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Determines whether a live exam session payload shows evidence of a genuine,
 * completed/submitted attempt. Failed, expired, paused, or in-progress attempts
 * do not qualify for Review answer-key disclosure.
 */
export function hasSubmittedExamAttempt(session: unknown): boolean {
  if (!isRecord(session)) return false;

  const design = isRecord(session.design) ? session.design : null;
  if (design && design.reviewable === false) {
    return false;
  }

  const exam = isRecord(session.exam) ? session.exam : null;
  if (exam) {
    const status = String(exam.status ?? "").trim().toLowerCase();
    if (NON_SUBMITTED_OR_DISQUALIFIED_STATUSES.has(status)) {
      return false;
    }
    if (SUBMITTED_EXAM_STATUSES.has(status)) {
      return true;
    }
  }

  const actions = Array.isArray(session.examActions) ? session.examActions : [];
  return actions.some((action) => {
    if (!isRecord(action)) return false;
    const actionType = String(action.actionType ?? "").trim().toLowerCase();
    const status = String(action.status ?? "").trim().toLowerCase();
    if (NON_SUBMITTED_OR_DISQUALIFIED_STATUSES.has(status)) {
      return false;
    }
    return actionType === "actionexamsubmit";
  });
}

/**
 * Determines whether Tutor mode answer-key disclosure is authorized by the
 * server-returned exam session metadata (never by client query parameters alone).
 */
export function isServerAuthorizedTutorSession(session: unknown): boolean {
  if (!isRecord(session)) return false;

  const exam = isRecord(session.exam) ? session.exam : null;
  const serverSelectedMode = String(
    exam?.selectedMode ?? exam?.mode ?? session.selectedMode ?? session.mode ?? ""
  )
    .trim()
    .toLowerCase();

  if (serverSelectedMode !== "tutor") {
    return false;
  }

  // If the backend provides an explicit modes capability list, verify Tutor is enabled.
  if (Array.isArray(session.modes) && session.modes.length > 0) {
    const tutorEntry = session.modes.find(
      (m) => isRecord(m) && String(m.mode ?? "").trim().toLowerCase() === "tutor"
    );
    if (isRecord(tutorEntry) && tutorEntry.isEnabled === false) {
      return false;
    }
  }

  return true;
}

function sanitizeOptionRecord(opt: unknown): unknown {
  if (!isRecord(opt)) return opt;
  const sanitizedOpt = { ...opt };
  for (const key of PROTECTED_OPTION_FIELDS) {
    delete sanitizedOpt[key];
  }
  return sanitizedOpt;
}

function sanitizeMatrixRecord(matrix: unknown): unknown {
  if (!isRecord(matrix)) return matrix;
  const sanitizedMatrix = { ...matrix };
  if (Array.isArray(sanitizedMatrix.cells)) {
    sanitizedMatrix.cells = sanitizedMatrix.cells.map((cell) => {
      if (!isRecord(cell)) return cell;
      const sanitizedCell = { ...cell };
      for (const key of PROTECTED_CELL_FIELDS) {
        delete sanitizedCell[key];
      }
      return sanitizedCell;
    });
  }
  return sanitizedMatrix;
}

export function stripQuestionAnswerKeys(question: unknown, depth = 0): unknown {
  if (depth > 8) return question;
  if (Array.isArray(question)) {
    return question.map((item) => stripQuestionAnswerKeys(item, depth + 1));
  }
  if (!isRecord(question)) return question;

  const cloned: Record<string, unknown> = { ...question };

  // Never expose correct answer records or rationales in protected assessment delivery
  if ("questionCorrectAnswers" in cloned) {
    cloned.questionCorrectAnswers = [];
  }

  for (const key of PROTECTED_QUESTION_SCALAR_FIELDS) {
    if (key in cloned) {
      delete cloned[key];
    }
  }

  if (Array.isArray(cloned.questionOptions)) {
    cloned.questionOptions = cloned.questionOptions.map(sanitizeOptionRecord);
  }
  if (Array.isArray(cloned.options)) {
    cloned.options = cloned.options.map(sanitizeOptionRecord);
  }

  if (Array.isArray(cloned.questionMatrices)) {
    cloned.questionMatrices = cloned.questionMatrices.map(sanitizeMatrixRecord);
  }
  if (Array.isArray(cloned.matrices)) {
    cloned.matrices = cloned.matrices.map(sanitizeMatrixRecord);
  }

  for (const nestedKey of ["subQuestions", "caseQuestions", "childQuestions", "questions", "items"]) {
    if (Array.isArray(cloned[nestedKey])) {
      cloned[nestedKey] = (cloned[nestedKey] as unknown[]).map((q) =>
        stripQuestionAnswerKeys(q, depth + 1)
      );
    }
  }

  if (isRecord(cloned.question)) {
    cloned.question = stripQuestionAnswerKeys(cloned.question, depth + 1);
  }

  return cloned;
}

function sanitizeSectionRecord(section: unknown): unknown {
  if (!isRecord(section)) return section;
  const sanitizedSection: Record<string, unknown> = { ...section };
  if (Array.isArray(sanitizedSection.questions)) {
    sanitizedSection.questions = sanitizedSection.questions.map((q) =>
      stripQuestionAnswerKeys(q)
    );
  }
  if (Array.isArray(sanitizedSection.items)) {
    sanitizedSection.items = sanitizedSection.items.map((q) =>
      stripQuestionAnswerKeys(q)
    );
  }
  return sanitizedSection;
}

/**
 * Strips answer keys, correctness flags, and explanations from a live exam session
 * unless the server-returned session itself authorizes Tutor mode or an already-submitted
 * Review mode. When `requireServerTutorClaim` is true (used by all BFF HTTP routes),
 * client-supplied query parameters alone cannot unlock Tutor answer keys.
 */
export function stripAnswerKeysFromExamSession(
  data: unknown,
  options?: { mode?: string | null; requireServerTutorClaim?: boolean }
): unknown {
  if (!isRecord(data)) return data;

  const requestedMode = String(options?.mode ?? "").trim().toLowerCase();
  const exam = isRecord(data.exam) ? data.exam : null;
  const serverSelectedMode = String(
    exam?.selectedMode ?? exam?.mode ?? data.selectedMode ?? data.mode ?? ""
  )
    .trim()
    .toLowerCase();

  const isTutorMode = options?.requireServerTutorClaim
    ? isServerAuthorizedTutorSession(data)
    : serverSelectedMode
      ? isServerAuthorizedTutorSession(data)
      : requestedMode === "tutor";

  const isAuthorizedReviewMode =
    (requestedMode === "review" || serverSelectedMode === "review") &&
    hasSubmittedExamAttempt(data);

  if (isTutorMode || isAuthorizedReviewMode) {
    return data;
  }

  const cloned: Record<string, unknown> = { ...data };

  if (isRecord(cloned.exam)) {
    const sanitizedExam = { ...cloned.exam };
    for (const key of PROTECTED_EXAM_META_FIELDS) {
      delete sanitizedExam[key];
    }
    cloned.exam = sanitizedExam;
  }

  if (Array.isArray(cloned.sections)) {
    cloned.sections = cloned.sections.map(sanitizeSectionRecord);
  }

  if (Array.isArray(cloned.questions)) {
    cloned.questions = cloned.questions.map((q) => stripQuestionAnswerKeys(q));
  }

  return cloned;
}

/**
 * Strips answer-key fields from question-bank list or single-item responses (`question/route.ts`).
 */
export function stripAnswerKeysFromQuestionList(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map((q) => stripQuestionAnswerKeys(q));
  }
  if (!isRecord(data)) return data;

  const cloned: Record<string, unknown> = { ...data };
  for (const listKey of ["items", "questions", "results"]) {
    if (Array.isArray(cloned[listKey])) {
      cloned[listKey] = (cloned[listKey] as unknown[]).map((q) =>
        stripQuestionAnswerKeys(q)
      );
    }
  }
  if (isRecord(cloned.data)) {
    cloned.data = stripAnswerKeysFromQuestionList(cloned.data);
  }
  // Also sanitize if data itself is a single question object
  return stripQuestionAnswerKeys(cloned);
}

/**
 * Strips answer-key fields from section-bank responses (`section/route.ts`).
 */
export function stripAnswerKeysFromSectionPayload(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map(sanitizeSectionRecord);
  }
  if (!isRecord(data)) return data;

  const cloned: Record<string, unknown> = { ...data };
  for (const listKey of ["items", "sections", "results"]) {
    if (Array.isArray(cloned[listKey])) {
      cloned[listKey] = (cloned[listKey] as unknown[]).map(sanitizeSectionRecord);
    }
  }
  return sanitizeSectionRecord(cloned);
}

function findForbiddenClientField(value: unknown, depth = 0): string | null {
  if (depth > 10 || value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findForbiddenClientField(item, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (!isRecord(value)) return null;

  for (const [key, nested] of Object.entries(value)) {
    if (
      FORBIDDEN_CLIENT_UPSERT_FIELDS.has(key) ||
      FORBIDDEN_CLIENT_UPSERT_FIELDS_LOWER.has(key.toLowerCase())
    ) {
      return key;
    }
    const nestedFound = findForbiddenClientField(nested, depth + 1);
    if (nestedFound) return nestedFound;
  }
  return null;
}

/**
 * Validates client exam upsert payloads (`exam/upserts/route.ts`):
 * - Rejects client-forged scoring, correctness, or learner-identity fields (top-level and nested).
 * - Verifies `submissionType` matches `actionGroup`.
 * - Enforces required exam/question identifiers.
 * - Enforces server-side SATA selection validation for multiple-select answers.
 */
export function validateUpsertPayloadIntegrity(
  body: unknown,
  actionGroup: string
): { valid: boolean; error?: string } {
  if (!isRecord(body)) {
    return { valid: false, error: "Bad Request: Request body must be a JSON object." };
  }

  const forbiddenKey = findForbiddenClientField(body);
  if (forbiddenKey) {
    return {
      valid: false,
      error: `Bad Request: Client-supplied authoritative field "${forbiddenKey}" is not permitted.`,
    };
  }

  const submissionType = typeof body.submissionType === "string" ? body.submissionType.trim() : "";
  if (!submissionType) {
    return { valid: false, error: "Bad Request: Missing submissionType in request body." };
  }

  const expectedGroup = SUBMISSION_TYPE_TO_GROUP[submissionType];
  if (!expectedGroup || expectedGroup !== actionGroup) {
    return {
      valid: false,
      error: `Bad Request: submissionType "${submissionType}" is invalid for actionGroup "${actionGroup}".`,
    };
  }

  const hasExamRef =
    (typeof body.examId === "number" && Number.isInteger(body.examId) && body.examId > 0) ||
    (typeof body.examGuidId === "string" && body.examGuidId.trim().length > 0);
  if (!hasExamRef) {
    return {
      valid: false,
      error: "Bad Request: A valid examId or examGuidId is required.",
    };
  }

  if (actionGroup === "ExamAnswers" || actionGroup === "QuestionActions") {
    const hasQuestionRef =
      (typeof body.questionId === "number" &&
        Number.isInteger(body.questionId) &&
        body.questionId > 0) ||
      (typeof body.questionGuidId === "string" && body.questionGuidId.trim().length > 0);
    if (!hasQuestionRef) {
      return {
        valid: false,
        error: "Bad Request: A valid questionId or questionGuidId is required.",
      };
    }
  }

  if (actionGroup === "ExamAnswers") {
    if (body.answer === undefined || body.answer === null) {
      return {
        valid: false,
        error: "Bad Request: An answer payload is required for ExamAnswers.",
      };
    }
    if (typeof body.answer === "string" && body.answer.trim().length === 0) {
      return {
        valid: false,
        error: "Bad Request: Answer payload cannot be empty.",
      };
    }

    if (SATA_SUBMISSION_TYPES.has(submissionType)) {
      if (!Array.isArray(body.answer)) {
        return {
          valid: false,
          error: "Bad Request: Multiple-select (SATA) answers must be an array of option IDs.",
        };
      }

      if (body.answer.length === 0) {
        return {
          valid: false,
          error: "Bad Request: At least one option must be selected for SATA answers.",
        };
      }

      const normalizedIds = new Set<string>();
      for (const optionId of body.answer) {
        const isPositiveInt =
          typeof optionId === "number" && Number.isInteger(optionId) && optionId > 0;
        const isNonEmptyString =
          typeof optionId === "string" && optionId.trim().length > 0;
        if (!isPositiveInt && !isNonEmptyString) {
          return {
            valid: false,
            error: "Bad Request: SATA option IDs must be positive integers or non-empty strings.",
          };
        }
        const key = String(optionId).trim();
        if (normalizedIds.has(key)) {
          return {
            valid: false,
            error: "Bad Request: Duplicate option IDs are not permitted in SATA answers.",
          };
        }
        normalizedIds.add(key);
      }

      if (body.requiredSelectionCount !== undefined) {
        if (
          typeof body.requiredSelectionCount !== "number" ||
          !Number.isInteger(body.requiredSelectionCount) ||
          body.requiredSelectionCount < 1
        ) {
          return {
            valid: false,
            error: "Bad Request: requiredSelectionCount must be a positive integer.",
          };
        }
        const sataCheck = validateSataSelectionCount(
          body.answer.length,
          body.requiredSelectionCount
        );
        if (!sataCheck.valid) {
          return {
            valid: false,
            error: sataCheck.error ?? "Bad Request: Invalid SATA selection count.",
          };
        }
      }
    }
  }

  return { valid: true };
}
