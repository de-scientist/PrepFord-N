import type { FrontendDataProvider, ProviderCapabilities } from "./provider";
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

export class LiveProviderUnavailableError extends Error {
  readonly code = "LIVE_PROVIDER_UNAVAILABLE";
  constructor(
    message = "Live assessment provider is unavailable or not yet connected. Simulated fixtures are disabled in production."
  ) {
    super(message);
    this.name = "LiveProviderUnavailableError";
  }
}

function failUnavailable(): never {
  throw new LiveProviderUnavailableError();
}

/**
 * Production fail-closed guard provider.
 * Ensures production builds never silently fall back to DevFixtureProvider or DEV_QUESTIONS.
 */
export class LiveBackendUnavailableProvider implements FrontendDataProvider {
  readonly providerName: string = "PrepFord Live Backend Guard (Simulated Fixtures Disabled)";
  readonly isSimulated = false;
  readonly capabilities: ProviderCapabilities = {
    simulatedAssessment: false,
    liveQuestionDelivery: false,
    serverAuthoritativeScoring: false,
    persistentAttemptStorage: false,
    authoritativeResultRetrieval: false,
  };

  async getActiveUser(): Promise<FrontendUserProfile | null> {
    return null;
  }

  async signInAsDevRole(_role: DevUserRole, _emailOverride?: string): Promise<FrontendUserProfile> {
    void _role;
    void _emailOverride;
    throw new LiveProviderUnavailableError(
      "Simulated development sign-in is disabled in production."
    );
  }

  async signOut(): Promise<void> {}

  async updateUserProfile(): Promise<FrontendUserProfile> {
    return failUnavailable();
  }

  async listCourses(): Promise<FrontendCourse[]> {
    return failUnavailable();
  }

  async listSubjects(): Promise<FrontendSubject[]> {
    return failUnavailable();
  }

  async listStudyResources(): Promise<FrontendStudyResource[]> {
    return failUnavailable();
  }

  async toggleResourceRead(): Promise<FrontendStudyResource> {
    return failUnavailable();
  }

  async toggleResourceBookmark(): Promise<FrontendStudyResource> {
    return failUnavailable();
  }

  async listQuestions(
    _pathway: NclexPathwayId,
    _filters?: {
      clientNeedCode?: string;
      subjectId?: string;
      difficulty?: FrontendQuestion["difficulty"];
    }
  ): Promise<FrontendQuestion[]> {
    void _pathway;
    void _filters;
    return failUnavailable();
  }

  async listAttempts(
    _pathway: NclexPathwayId,
    _mode?: AssessmentMode
  ): Promise<FrontendAssessmentAttempt[]> {
    void _pathway;
    void _mode;
    return failUnavailable();
  }

  async recordAttempt(): Promise<FrontendAssessmentAttempt> {
    return failUnavailable();
  }

  async listFlashcardDecks(): Promise<FrontendFlashcardDeck[]> {
    return failUnavailable();
  }

  async createFlashcardDeck(): Promise<FrontendFlashcardDeck> {
    return failUnavailable();
  }

  async addFlashcard(): Promise<FrontendFlashcard> {
    return failUnavailable();
  }

  async reviewFlashcard(
    _deckId: string,
    _cardId: string,
    _rating: Sm2Rating
  ): Promise<FrontendFlashcard> {
    void _deckId;
    void _cardId;
    void _rating;
    return failUnavailable();
  }

  async listNotes(): Promise<FrontendStudyNote[]> {
    return failUnavailable();
  }

  async saveNote(): Promise<FrontendStudyNote> {
    return failUnavailable();
  }

  async deleteNote(): Promise<void> {
    return failUnavailable();
  }

  async listBookmarks(): Promise<FrontendBookmark[]> {
    return failUnavailable();
  }

  async removeBookmark(): Promise<void> {
    return failUnavailable();
  }

  async listVideos(): Promise<FrontendVideoLecture[]> {
    return failUnavailable();
  }

  async updateVideoProgress(): Promise<FrontendVideoLecture> {
    return failUnavailable();
  }

  async listNotifications(): Promise<FrontendNotification[]> {
    return failUnavailable();
  }

  async markNotificationRead(): Promise<void> {
    return failUnavailable();
  }

  async markAllNotificationsRead(): Promise<void> {
    return failUnavailable();
  }

  async listSubscriptionPlans(): Promise<FrontendSubscriptionPlan[]> {
    return failUnavailable();
  }

  async activateSimulatedPlan(): Promise<FrontendUserProfile> {
    return failUnavailable();
  }

  async listSecuritySessions(): Promise<FrontendSecuritySession[]> {
    return failUnavailable();
  }

  async revokeSecuritySession(): Promise<void> {
    return failUnavailable();
  }

  async submitSupportTicket(): Promise<FrontendSupportTicket> {
    return failUnavailable();
  }

  async resetDevState(): Promise<void> {
    return failUnavailable();
  }
}
