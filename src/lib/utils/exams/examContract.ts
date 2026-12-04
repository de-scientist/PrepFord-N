/**
 * Normalizes exam items to ensure full contract parity between legacy consumers
 * expecting `name` and backend responses returning `title` (DEF-04).
 */
export interface NormalizedExamItem extends Record<string, unknown> {
  id?: number | string;
  guidId?: string;
  title?: string;
  name?: string;
  [key: string]: unknown;
}

export function normalizeExamItemContract<T extends Record<string, unknown>>(
  item: T
): T & { title?: string; name?: string } {
  if (!item || typeof item !== "object") return item as T & { title?: string; name?: string };
  const rawTitle =
    item.title !== undefined && item.title !== null && String(item.title).trim() !== ""
      ? String(item.title)
      : undefined;
  const rawName =
    item.name !== undefined && item.name !== null && String(item.name).trim() !== ""
      ? String(item.name)
      : undefined;

  const canonical = rawTitle ?? rawName;
  return {
    ...item,
    title: rawTitle ?? canonical,
    name: rawName ?? canonical,
  };
}

export function normalizeExamPayload<T>(data: T): T {
  if (!data || typeof data !== "object") return data;
  const d = data as { items?: Array<Record<string, unknown>> } & Record<string, unknown>;
  if (Array.isArray(d.items)) {
    d.items = d.items.map(normalizeExamItemContract);
  } else if ("id" in d || "guidId" in d) {
    return normalizeExamItemContract(d) as T;
  }
  return d as T;
}

export const DEFAULT_EXAM_QUESTION_COUNT = 50;

export interface QuestionCountValidation {
  valid: boolean;
  count: number;
  error?: string;
}

/**
 * Validates an exact custom question count against the available question pool.
 */
export function validateExactQuestionCount(
  rawCount: string | number,
  availableQuestions: number
): QuestionCountValidation {
  const parsed = typeof rawCount === "number" ? rawCount : Number(String(rawCount).trim());
  if (!Number.isInteger(parsed) || parsed < 1) {
    return {
      valid: false,
      count: 0,
      error: "Enter a whole number of at least 1 question.",
    };
  }
  if (availableQuestions > 0 && parsed > availableQuestions) {
    return {
      valid: false,
      count: parsed,
      error: `Requested ${parsed} questions, but only ${availableQuestions} are available in your selected pool.`,
    };
  }
  return { valid: true, count: parsed };
}

/**
 * Extracts an exact required selection count from a SATA question contract when specified.
 * Returns null for open-ended "Select all that apply" questions without an exact count constraint.
 */
export function getRequiredSataSelectionCount(
  question: Record<string, unknown> | null | undefined
): number | null {
  if (!question || typeof question !== "object") return null;

  const explicitFields = [
    question.exactSelectionCount,
    question.requiredSelectionCount,
    question.requiredSelections,
  ];
  for (const field of explicitFields) {
    const n = Number(field);
    if (Number.isInteger(n) && n > 0) return n;
  }

  const minSel = Number(question.minSelections);
  const maxSel = Number(question.maxSelections);
  if (Number.isInteger(minSel) && Number.isInteger(maxSel) && minSel > 0 && minSel === maxSel) {
    return minSel;
  }

  return null;
}

export function validateSataSelectionCount(
  selectedCount: number,
  requiredCount: number | null
): { valid: boolean; error?: string } {
  if (requiredCount === null) {
    return { valid: true };
  }
  if (selectedCount !== requiredCount) {
    return {
      valid: false,
      error: `Please select exactly ${requiredCount} option${requiredCount === 1 ? "" : "s"} (${selectedCount} selected).`,
    };
  }
  return { valid: true };
}

export type SataProgressQuestion = {
  id: string;
  format: string;
  requiredSelectionCount?: number | null;
};

export function findFirstInvalidSataResponse(
  questions: readonly SataProgressQuestion[],
  answers: Readonly<Record<string, readonly string[] | undefined>>
): { questionIndex: number; error: string } | null {
  for (let questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
    const question = questions[questionIndex];
    if (question.format !== "sata") continue;

    const result = validateSataSelectionCount(
      answers[question.id]?.length ?? 0,
      question.requiredSelectionCount ?? null
    );
    if (!result.valid) {
      return {
        questionIndex,
        error: result.error ?? "Please check your SATA selection count.",
      };
    }
  }

  return null;
}
