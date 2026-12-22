export type CanonicalExamMode = "Exam" | "Tutor" | "Review" | "Preview";

export interface ExamModeCapabilities {
  canonicalMode: CanonicalExamMode;
  showFeedback: boolean;
  canShowCorrectAnswer: boolean;
  showCorrectByDefault: boolean;
  canShowHint: boolean;
  canShowFlag: boolean;
  isReadOnly: boolean;
  isTimed: boolean;
  allowSubmit: boolean;
}

export function normalizeExamModeParam(
  rawMode?: string | null
): CanonicalExamMode | null;

export function getExamModeCapabilities(
  rawMode?: string | null
): ExamModeCapabilities;
