/**
 * PrepFord — Canonical Examination Mode Query Normalization & Resolution (Pure ESM)
 *
 * Carried forward from QuizNurse (Nurvia-Prep) to ensure Exam, Review, and Tutor
 * (including Practice alias) remain distinct behavioural modes.
 */

/**
 * @param {string | null | undefined} rawMode
 * @returns {'Exam' | 'Tutor' | 'Review' | 'Preview' | null}
 */
export function normalizeExamModeParam(rawMode) {
  if (typeof rawMode !== 'string') return null;
  const token = rawMode.trim().toLowerCase();
  if (!token) return null;
  if (token === 'exam' || token === 'assessment' || token === 'test') return 'Exam';
  if (token === 'tutor' || token === 'practice') return 'Tutor';
  if (token === 'review') return 'Review';
  if (token === 'preview') return 'Preview';
  return null;
}

/**
 * @param {string | null | undefined} rawMode
 * @returns {{
 *   canonicalMode: 'Exam' | 'Tutor' | 'Review' | 'Preview';
 *   showFeedback: boolean;
 *   canShowCorrectAnswer: boolean;
 *   showCorrectByDefault: boolean;
 *   canShowHint: boolean;
 *   canShowFlag: boolean;
 *   isReadOnly: boolean;
 *   isTimed: boolean;
 *   allowSubmit: boolean;
 * }}
 */
export function getExamModeCapabilities(rawMode) {
  const canonicalMode = normalizeExamModeParam(rawMode) ?? 'Exam';
  if (canonicalMode === 'Review') {
    return {
      canonicalMode: 'Review',
      showFeedback: true,
      canShowCorrectAnswer: true,
      showCorrectByDefault: true,
      canShowHint: false,
      canShowFlag: true,
      isReadOnly: true,
      isTimed: false,
      allowSubmit: false,
    };
  }
  if (canonicalMode === 'Tutor') {
    const rawToken = String(rawMode ?? '').trim().toLowerCase();
    return {
      canonicalMode: 'Tutor',
      showFeedback: true,
      canShowCorrectAnswer: true,
      showCorrectByDefault: false,
      canShowHint: true,
      canShowFlag: rawToken !== 'tutor',
      isReadOnly: false,
      isTimed: false,
      allowSubmit: true,
    };
  }
  if (canonicalMode === 'Preview') {
    return {
      canonicalMode: 'Preview',
      showFeedback: false,
      canShowCorrectAnswer: false,
      showCorrectByDefault: false,
      canShowHint: false,
      canShowFlag: false,
      isReadOnly: true,
      isTimed: false,
      allowSubmit: false,
    };
  }
  return {
    canonicalMode: 'Exam',
    showFeedback: false,
    canShowCorrectAnswer: false,
    showCorrectByDefault: false,
    canShowHint: false,
    canShowFlag: true,
    isReadOnly: false,
    isTimed: true,
    allowSubmit: true,
  };
}
