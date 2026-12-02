export type NclexPathwayId = "NCLEX_RN" | "NCLEX_PN";
export type PathwaySlug = "nclex-rn" | "nclex-pn";

export type DevUserRole =
  | "learner_rn"
  | "learner_pn"
  | "admin"
  | "exam_manager"
  | "content_manager";

export interface FrontendUserPreferences {
  dailyStudyGoalMinutes: number;
  emailReminders: boolean;
  calmTimerDefault: boolean;
  immediateTutorRationales: boolean;
  highContrastCharts: boolean;
}

export interface FrontendUserProfile {
  id: string;
  fullName: string;
  email: string;
  role: DevUserRole;
  pathway: NclexPathwayId;
  avatarInitials: string;
  planName: string;
  planStatus: "active" | "trial" | "none";
  planRenewsOn: string | null;
  studyStreakDays: number;
  targetExamDate: string;
  schoolOrProgram: string;
  preferences: FrontendUserPreferences;
  isDevSimulated: true;
}

export interface FrontendCourse {
  id: string;
  pathway: NclexPathwayId;
  code: string;
  title: string;
  description: string;
  subjectCount: number;
  resourceCount: number;
  completionPercent: number;
}

export interface FrontendSubject {
  id: string;
  courseId: string;
  pathway: NclexPathwayId;
  clientNeedCode: string;
  title: string;
  description: string;
  questionCount: number;
  resourceCount: number;
  masteryPercent: number | null;
}

export interface FrontendStudyResource {
  id: string;
  pathway: NclexPathwayId;
  courseId: string;
  subjectId: string;
  clientNeedCode: string;
  topic: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  learningObjectives: string[];
  estimatedMinutes: number;
  highYield: boolean;
  readCompleted: boolean;
  bookmarked: boolean;
}

export type QuestionFormat =
  | "single-choice"
  | "sata"
  | "clinical-scenario"
  | "numeric";

export type QuestionDifficulty = "easy" | "moderate" | "hard";

export interface QuestionOption {
  id: string;
  label: string;
  text: string;
}

export interface ClinicalExhibit {
  title: string;
  type: "labs" | "vitals" | "orders" | "nurses-notes";
  rows: { label: string; value: string; flag?: "normal" | "high" | "low" | "critical" }[];
}

export interface FrontendQuestion {
  id: string;
  pathway: NclexPathwayId;
  format: QuestionFormat;
  clientNeedCode: string;
  subjectId: string;
  difficulty: QuestionDifficulty;
  stem: string;
  scenario?: string;
  exhibit?: ClinicalExhibit;
  options: QuestionOption[];
  correctOptionIds: string[];
  requiredSelectionCount?: number;
  rationale: string;
  clinicalTakeaway: string;
}

export type AssessmentMode = "cat" | "rat" | "standalone";
export type ExamDeliveryMode = "assessment" | "tutor";
export type ReadinessTier = "Very High" | "High" | "Borderline" | "Low";

export interface ClientNeedScoreSlice {
  code: string;
  name: string;
  correct: number;
  total: number;
  scorePercent: number | null;
}

export interface FrontendAssessmentAttempt {
  id: string;
  pathway: NclexPathwayId;
  mode: AssessmentMode;
  deliveryMode: ExamDeliveryMode;
  title: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  readinessTier?: ReadinessTier;
  stoppingReason?: string;
  difficultyProgression?: { itemIndex: number; difficulty: QuestionDifficulty; correct: boolean }[];
  clientNeedBreakdown: ClientNeedScoreSlice[];
  questionIds: string[];
  answersByQuestionId: Record<string, string[]>;
  flaggedQuestionIds: string[];
  notesByQuestionId: Record<string, string>;
  isSimulated: true;
}

export interface FrontendFlashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  clientNeedCode: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
}

export interface FrontendFlashcardDeck {
  id: string;
  pathway: NclexPathwayId;
  title: string;
  description: string;
  clientNeedCode: string;
  cards: FrontendFlashcard[];
}

export type Sm2Rating = 0 | 1 | 2 | 3; // Again, Hard, Good, Easy

export interface FrontendStudyNote {
  id: string;
  pathway: NclexPathwayId;
  title: string;
  content: string;
  folder: string;
  tags: string[];
  isPinned: boolean;
  isFavourite: boolean;
  isArchived: boolean;
  updatedAt: string;
}

export interface FrontendBookmark {
  id: string;
  pathway: NclexPathwayId;
  resourceType: "study_resource" | "question" | "video";
  targetId: string;
  title: string;
  category: string;
  href: string;
  createdAt: string;
}

export interface FrontendVideoLecture {
  id: string;
  pathway: NclexPathwayId;
  title: string;
  category: string;
  clientNeedCode: string;
  instructor: string;
  durationMinutes: number;
  description: string;
  keyTakeaways: string[];
  progressPercent: number;
  completed: boolean;
}

export interface FrontendNotification {
  id: string;
  title: string;
  message: string;
  category: "assessment" | "study" | "system" | "subscription";
  createdAt: string;
  read: boolean;
  href?: string;
}

export interface FrontendSubscriptionPlan {
  id: string;
  pathway: NclexPathwayId;
  name: string;
  interval: "month" | "quarter" | "biannual";
  priceUsd: number;
  originalPriceUsd?: number;
  badge?: string;
  popular?: boolean;
  features: string[];
}

export interface FrontendSecuritySession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

export interface FrontendAuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: "info" | "warning" | "security";
}

export interface FrontendSupportTicket {
  id: string;
  subject: string;
  category: "technical" | "content" | "billing" | "feedback";
  message: string;
  status: "submitted_dev_simulation";
  createdAt: string;
}

export interface FrontendAdminUser {
  id: string;
  fullName: string;
  email: string;
  role: DevUserRole;
  pathway: NclexPathwayId;
  status: "active" | "invited" | "suspended";
  planName: string;
  lastActive: string;
}
