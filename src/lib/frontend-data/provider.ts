import type {
  AssessmentMode,
  DevUserRole,
  FrontendAssessmentAttempt,
  FrontendBookmark,
  FrontendCourse,
  FrontendFlashcard,
  FrontendFlashcardDeck,
  FrontendNotification,
  FrontendQuestion,
  FrontendSecuritySession,
  FrontendStudyNote,
  FrontendStudyResource,
  FrontendSubject,
  FrontendSubscriptionPlan,
  FrontendSupportTicket,
  FrontendUserProfile,
  FrontendVideoLecture,
  NclexPathwayId,
  Sm2Rating,
} from "./types";

export interface ProviderCapabilities {
  readonly simulatedAssessment: boolean;
  readonly liveQuestionDelivery: boolean;
  readonly serverAuthoritativeScoring: boolean;
  readonly persistentAttemptStorage: boolean;
  readonly authoritativeResultRetrieval: boolean;
}

/**
 * Decoupled Frontend Data Provider Contract.
 * UI components consume Application Services -> FrontendDataProvider.
 * During Phase K (backend paused), DevFixtureProvider implements this contract.
 * In production, simulated providers are isolated and disallowed; live backend
 * providers must explicitly declare their server-authoritative capabilities.
 */
export interface FrontendDataProvider {
  readonly providerName: string;
  readonly isSimulated: boolean;
  readonly capabilities: ProviderCapabilities;

  // Auth & Profile (Dev adapter)
  getActiveUser(): Promise<FrontendUserProfile | null>;
  signInAsDevRole(role: DevUserRole, emailOverride?: string): Promise<FrontendUserProfile>;
  signOut(): Promise<void>;
  updateUserProfile(patch: Partial<FrontendUserProfile>): Promise<FrontendUserProfile>;

  // Curriculum & Study Library
  listCourses(pathway: NclexPathwayId): Promise<FrontendCourse[]>;
  listSubjects(pathway: NclexPathwayId, courseId?: string): Promise<FrontendSubject[]>;
  listStudyResources(pathway: NclexPathwayId): Promise<FrontendStudyResource[]>;
  toggleResourceRead(resourceId: string): Promise<FrontendStudyResource>;
  toggleResourceBookmark(resourceId: string): Promise<FrontendStudyResource>;

  // Questions & Assessments (CAT, RAT, StandAlone)
  listQuestions(pathway: NclexPathwayId, filters?: {
    clientNeedCode?: string;
    subjectId?: string;
    difficulty?: FrontendQuestion["difficulty"];
  }): Promise<FrontendQuestion[]>;
  listAttempts(pathway: NclexPathwayId, mode?: AssessmentMode): Promise<FrontendAssessmentAttempt[]>;
  recordAttempt(attempt: FrontendAssessmentAttempt): Promise<FrontendAssessmentAttempt>;

  // Flashcards & SM-2 Spaced Repetition
  listFlashcardDecks(pathway: NclexPathwayId): Promise<FrontendFlashcardDeck[]>;
  createFlashcardDeck(input: {
    pathway: NclexPathwayId;
    title: string;
    description: string;
    clientNeedCode: string;
  }): Promise<FrontendFlashcardDeck>;
  addFlashcard(deckId: string, card: { front: string; back: string; clientNeedCode: string }): Promise<FrontendFlashcard>;
  reviewFlashcard(deckId: string, cardId: string, rating: Sm2Rating): Promise<FrontendFlashcard>;

  // Study Notes & Bookmarks
  listNotes(pathway: NclexPathwayId): Promise<FrontendStudyNote[]>;
  saveNote(note: Partial<FrontendStudyNote> & { pathway: NclexPathwayId; title: string; content: string }): Promise<FrontendStudyNote>;
  deleteNote(noteId: string): Promise<void>;
  listBookmarks(pathway: NclexPathwayId): Promise<FrontendBookmark[]>;
  removeBookmark(bookmarkId: string): Promise<void>;

  // Video Library
  listVideos(pathway: NclexPathwayId): Promise<FrontendVideoLecture[]>;
  updateVideoProgress(videoId: string, progressPercent: number): Promise<FrontendVideoLecture>;

  // Notifications
  listNotifications(): Promise<FrontendNotification[]>;
  markNotificationRead(notificationId: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Subscriptions & Security & Support
  listSubscriptionPlans(pathway?: NclexPathwayId): Promise<FrontendSubscriptionPlan[]>;
  activateSimulatedPlan(planId: string): Promise<FrontendUserProfile>;
  listSecuritySessions(): Promise<FrontendSecuritySession[]>;
  revokeSecuritySession(sessionId: string): Promise<void>;
  submitSupportTicket(input: {
    subject: string;
    category: FrontendSupportTicket["category"];
    message: string;
  }): Promise<FrontendSupportTicket>;

  resetDevState(): Promise<void>;
}
