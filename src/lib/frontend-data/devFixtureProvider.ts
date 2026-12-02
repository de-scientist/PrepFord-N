import {
  DEV_ADMIN_USERS,
  DEV_AUDIT_EVENTS,
  DEV_COURSES,
  DEV_FLASHCARD_DECKS,
  DEV_INITIAL_ATTEMPTS,
  DEV_NOTIFICATIONS,
  DEV_QUESTIONS,
  DEV_SECURITY_SESSIONS,
  DEV_STUDY_NOTES,
  DEV_STUDY_RESOURCES,
  DEV_SUBJECTS,
  DEV_SUBSCRIPTION_PLANS,
  DEV_USER_PROFILES,
  DEV_VIDEOS,
} from "./devFixtures";
import type { FrontendDataProvider } from "./provider";
import type {
  AssessmentMode,
  DevUserRole,
  FrontendAdminUser,
  FrontendAssessmentAttempt,
  FrontendAuditEvent,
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
  QuestionDifficulty,
  ReadinessTier,
  Sm2Rating,
} from "./types";

const DEV_STORAGE_KEY = "prepford_phase_k_dev_demo_state_v1";

interface DevDemoState {
  activeUser: FrontendUserProfile | null;
  courses: FrontendCourse[];
  subjects: FrontendSubject[];
  resources: FrontendStudyResource[];
  questions: FrontendQuestion[];
  attempts: FrontendAssessmentAttempt[];
  decks: FrontendFlashcardDeck[];
  notes: FrontendStudyNote[];
  videos: FrontendVideoLecture[];
  notifications: FrontendNotification[];
  plans: FrontendSubscriptionPlan[];
  sessions: FrontendSecuritySession[];
  tickets: FrontendSupportTicket[];
  adminUsers: FrontendAdminUser[];
  auditEvents: FrontendAuditEvent[];
}

function buildDefaultState(): DevDemoState {
  return {
    activeUser: structuredClone(DEV_USER_PROFILES.learner_rn),
    courses: structuredClone(DEV_COURSES),
    subjects: structuredClone(DEV_SUBJECTS),
    resources: structuredClone(DEV_STUDY_RESOURCES),
    questions: structuredClone(DEV_QUESTIONS),
    attempts: structuredClone(DEV_INITIAL_ATTEMPTS),
    decks: structuredClone(DEV_FLASHCARD_DECKS),
    notes: structuredClone(DEV_STUDY_NOTES),
    videos: structuredClone(DEV_VIDEOS),
    notifications: structuredClone(DEV_NOTIFICATIONS),
    plans: structuredClone(DEV_SUBSCRIPTION_PLANS),
    sessions: structuredClone(DEV_SECURITY_SESSIONS),
    tickets: [],
    adminUsers: structuredClone(DEV_ADMIN_USERS),
    auditEvents: structuredClone(DEV_AUDIT_EVENTS),
  };
}

/**
 * Exact PREform 4-tier Readiness thresholds:
 * Very High >= 75%, High 65-74%, Borderline 55-64%, Low < 55%.
 */
export function computeReadinessTier(scorePercent: number): ReadinessTier {
  if (scorePercent >= 75) return "Very High";
  if (scorePercent >= 65) return "High";
  if (scorePercent >= 55) return "Borderline";
  return "Low";
}

/**
 * Simulated CAT next-item selector (explicitly development-only; NOT a real IRT psychometric engine).
 */
export function selectNextSimulatedCatQuestion(
  pool: FrontendQuestion[],
  askedIds: Set<string>,
  lastWasCorrect: boolean | null,
  currentDifficulty: QuestionDifficulty
): { question: FrontendQuestion | null; nextDifficulty: QuestionDifficulty } {
  const remaining = pool.filter((q) => !askedIds.has(q.id));
  if (remaining.length === 0) {
    return { question: null, nextDifficulty: currentDifficulty };
  }

  let target: QuestionDifficulty = currentDifficulty;
  if (lastWasCorrect === true) {
    target = currentDifficulty === "easy" ? "moderate" : "hard";
  } else if (lastWasCorrect === false) {
    target = currentDifficulty === "hard" ? "moderate" : "easy";
  }

  const exactMatch = remaining.find((q) => q.difficulty === target);
  if (exactMatch) return { question: exactMatch, nextDifficulty: target };

  return { question: remaining[0], nextDifficulty: remaining[0].difficulty };
}

/**
 * Standard SM-2 Spaced Repetition interval calculation.
 */
export function applySm2Rating(card: FrontendFlashcard, rating: Sm2Rating): FrontendFlashcard {
  const quality = rating === 0 ? 1 : rating === 1 ? 3 : rating === 2 ? 4 : 5;
  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + intervalDays);

  return {
    ...card,
    repetitions,
    intervalDays,
    easeFactor,
    dueAt: dueDate.toISOString(),
  };
}

export class DevFixtureProvider implements FrontendDataProvider {
  readonly providerName = "PrepFord DevFixtureProvider (Phase K Frontend-Only)";
  readonly isSimulated = true;
  private memoryState: DevDemoState | null = null;

  private loadState(): DevDemoState {
    if (this.memoryState) return this.memoryState;
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(DEV_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<DevDemoState>;
          this.memoryState = { ...buildDefaultState(), ...parsed };
          return this.memoryState;
        }
      } catch {
        // Ignore corrupted local dev storage and reset cleanly
      }
    }
    this.memoryState = buildDefaultState();
    return this.memoryState;
  }

  private persistState(state: DevDemoState): void {
    this.memoryState = state;
    if (typeof window !== "undefined") {
      try {
        // Only non-sensitive demonstration data is stored in localStorage
        window.localStorage.setItem(DEV_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors in restricted browsers
      }
    }
  }

  async getActiveUser(): Promise<FrontendUserProfile | null> {
    return this.loadState().activeUser;
  }

  async signInAsDevRole(role: DevUserRole, emailOverride?: string): Promise<FrontendUserProfile> {
    const state = this.loadState();
    const template = structuredClone(DEV_USER_PROFILES[role]);
    if (emailOverride && emailOverride.trim()) {
      template.email = emailOverride.trim();
    }
    state.activeUser = template;
    this.persistState(state);
    return template;
  }

  async signOut(): Promise<void> {
    const state = this.loadState();
    state.activeUser = null;
    this.persistState(state);
  }

  async updateUserProfile(patch: Partial<FrontendUserProfile>): Promise<FrontendUserProfile> {
    const state = this.loadState();
    const base = state.activeUser ?? structuredClone(DEV_USER_PROFILES.learner_rn);
    const updated: FrontendUserProfile = {
      ...base,
      ...patch,
      preferences: {
        ...base.preferences,
        ...(patch.preferences ?? {}),
      },
      isDevSimulated: true,
    };
    state.activeUser = updated;
    this.persistState(state);
    return updated;
  }

  async listCourses(pathway: NclexPathwayId): Promise<FrontendCourse[]> {
    return this.loadState().courses.filter((c) => c.pathway === pathway);
  }

  async listSubjects(pathway: NclexPathwayId, courseId?: string): Promise<FrontendSubject[]> {
    return this.loadState().subjects.filter(
      (s) => s.pathway === pathway && (!courseId || s.courseId === courseId)
    );
  }

  async listStudyResources(pathway: NclexPathwayId): Promise<FrontendStudyResource[]> {
    return this.loadState().resources.filter((r) => r.pathway === pathway);
  }

  async toggleResourceRead(resourceId: string): Promise<FrontendStudyResource> {
    const state = this.loadState();
    const target = state.resources.find((r) => r.id === resourceId);
    if (!target) throw new Error(`Study resource not found: ${resourceId}`);
    target.readCompleted = !target.readCompleted;
    this.persistState(state);
    return { ...target };
  }

  async toggleResourceBookmark(resourceId: string): Promise<FrontendStudyResource> {
    const state = this.loadState();
    const target = state.resources.find((r) => r.id === resourceId);
    if (!target) throw new Error(`Study resource not found: ${resourceId}`);
    target.bookmarked = !target.bookmarked;
    this.persistState(state);
    return { ...target };
  }

  async listQuestions(
    pathway: NclexPathwayId,
    filters?: {
      clientNeedCode?: string;
      subjectId?: string;
      difficulty?: QuestionDifficulty;
    }
  ): Promise<FrontendQuestion[]> {
    return this.loadState().questions.filter((q) => {
      if (q.pathway !== pathway) return false;
      if (filters?.clientNeedCode && q.clientNeedCode !== filters.clientNeedCode) return false;
      if (filters?.subjectId && q.subjectId !== filters.subjectId) return false;
      if (filters?.difficulty && q.difficulty !== filters.difficulty) return false;
      return true;
    });
  }

  async createQuestion(question: Omit<FrontendQuestion, "id">): Promise<FrontendQuestion> {
    const state = this.loadState();
    const created: FrontendQuestion = {
      ...question,
      id: `q-custom-${Date.now()}`,
    };
    state.questions.unshift(created);
    state.auditEvents.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace("T", " "),
      actor: state.activeUser?.fullName ?? "Dev Admin",
      action: `Created ${question.pathway} question (${question.clientNeedCode})`,
      target: created.id,
      severity: "info",
    });
    this.persistState(state);
    return created;
  }

  async listAttempts(
    pathway: NclexPathwayId,
    mode?: AssessmentMode
  ): Promise<FrontendAssessmentAttempt[]> {
    return this.loadState()
      .attempts.filter((a) => a.pathway === pathway && (!mode || a.mode === mode))
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
  }

  async recordAttempt(attempt: FrontendAssessmentAttempt): Promise<FrontendAssessmentAttempt> {
    const state = this.loadState();
    state.attempts.unshift(attempt);
    state.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: `${attempt.mode.toUpperCase()} Completed (${attempt.scorePercent}%)`,
      message: `${attempt.title} recorded in local development mode.`,
      category: "assessment",
      createdAt: new Date().toISOString(),
      read: false,
    });
    this.persistState(state);
    return attempt;
  }

  async listFlashcardDecks(pathway: NclexPathwayId): Promise<FrontendFlashcardDeck[]> {
    return this.loadState().decks.filter((d) => d.pathway === pathway);
  }

  async createFlashcardDeck(input: {
    pathway: NclexPathwayId;
    title: string;
    description: string;
    clientNeedCode: string;
  }): Promise<FrontendFlashcardDeck> {
    const state = this.loadState();
    const deck: FrontendFlashcardDeck = {
      id: `deck-${Date.now()}`,
      pathway: input.pathway,
      title: input.title.trim(),
      description: input.description.trim(),
      clientNeedCode: input.clientNeedCode,
      cards: [],
    };
    state.decks.unshift(deck);
    this.persistState(state);
    return deck;
  }

  async addFlashcard(
    deckId: string,
    card: { front: string; back: string; clientNeedCode: string }
  ): Promise<FrontendFlashcard> {
    const state = this.loadState();
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) throw new Error(`Deck not found: ${deckId}`);
    const created: FrontendFlashcard = {
      id: `fc-${Date.now()}`,
      deckId,
      front: card.front.trim(),
      back: card.back.trim(),
      clientNeedCode: card.clientNeedCode,
      easeFactor: 2.5,
      intervalDays: 1,
      repetitions: 0,
      dueAt: new Date().toISOString(),
    };
    deck.cards.push(created);
    this.persistState(state);
    return created;
  }

  async reviewFlashcard(
    deckId: string,
    cardId: string,
    rating: Sm2Rating
  ): Promise<FrontendFlashcard> {
    const state = this.loadState();
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) throw new Error(`Deck not found: ${deckId}`);
    const idx = deck.cards.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error(`Card not found: ${cardId}`);
    const updated = applySm2Rating(deck.cards[idx], rating);
    deck.cards[idx] = updated;
    this.persistState(state);
    return updated;
  }

  async listNotes(pathway: NclexPathwayId): Promise<FrontendStudyNote[]> {
    return this.loadState()
      .notes.filter((n) => n.pathway === pathway)
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }

  async saveNote(
    note: Partial<FrontendStudyNote> & {
      pathway: NclexPathwayId;
      title: string;
      content: string;
    }
  ): Promise<FrontendStudyNote> {
    const state = this.loadState();
    const now = new Date().toISOString();
    if (note.id) {
      const idx = state.notes.findIndex((n) => n.id === note.id);
      if (idx !== -1) {
        const updated: FrontendStudyNote = {
          ...state.notes[idx],
          ...note,
          updatedAt: now,
        };
        state.notes[idx] = updated;
        this.persistState(state);
        return updated;
      }
    }
    const created: FrontendStudyNote = {
      id: `note-${Date.now()}`,
      pathway: note.pathway,
      title: note.title.trim(),
      content: note.content,
      folder: note.folder ?? "General Clinical Notes",
      tags: note.tags ?? [],
      isPinned: note.isPinned ?? false,
      isFavourite: note.isFavourite ?? false,
      isArchived: note.isArchived ?? false,
      updatedAt: now,
    };
    state.notes.unshift(created);
    this.persistState(state);
    return created;
  }

  async deleteNote(noteId: string): Promise<void> {
    const state = this.loadState();
    state.notes = state.notes.filter((n) => n.id !== noteId);
    this.persistState(state);
  }

  async listBookmarks(pathway: NclexPathwayId): Promise<FrontendBookmark[]> {
    const state = this.loadState();
    const slug = pathway === "NCLEX_RN" ? "nclex-rn" : "nclex-pn";
    const resourceBookmarks: FrontendBookmark[] = state.resources
      .filter((r) => r.pathway === pathway && r.bookmarked)
      .map((r) => ({
        id: `bm-res-${r.id}`,
        pathway,
        resourceType: "study_resource",
        targetId: r.id,
        title: r.title,
        category: r.topic,
        href: `/dashboards/${slug}/vista/study/hub`,
        createdAt: "2026-12-01T12:00:00Z",
      }));

    const flaggedIds = new Set<string>();
    state.attempts
      .filter((a) => a.pathway === pathway)
      .forEach((a) => a.flaggedQuestionIds.forEach((qid) => flaggedIds.add(qid)));

    const questionBookmarks: FrontendBookmark[] = state.questions
      .filter((q) => q.pathway === pathway && flaggedIds.has(q.id))
      .map((q) => ({
        id: `bm-q-${q.id}`,
        pathway,
        resourceType: "question",
        targetId: q.id,
        title: q.stem.slice(0, 90) + (q.stem.length > 90 ? "…" : ""),
        category: `Flagged Question (${q.clientNeedCode})`,
        href: `/dashboards/${slug}/vista/assessment/standalone`,
        createdAt: "2026-12-01T15:00:00Z",
      }));

    return [...resourceBookmarks, ...questionBookmarks];
  }

  async removeBookmark(bookmarkId: string): Promise<void> {
    const state = this.loadState();
    if (bookmarkId.startsWith("bm-res-")) {
      const resId = bookmarkId.replace("bm-res-", "");
      const target = state.resources.find((r) => r.id === resId);
      if (target) target.bookmarked = false;
    } else if (bookmarkId.startsWith("bm-q-")) {
      const qId = bookmarkId.replace("bm-q-", "");
      state.attempts.forEach((a) => {
        a.flaggedQuestionIds = a.flaggedQuestionIds.filter((id) => id !== qId);
      });
    }
    this.persistState(state);
  }

  async listVideos(pathway: NclexPathwayId): Promise<FrontendVideoLecture[]> {
    return this.loadState().videos.filter((v) => v.pathway === pathway);
  }

  async updateVideoProgress(
    videoId: string,
    progressPercent: number
  ): Promise<FrontendVideoLecture> {
    const state = this.loadState();
    const video = state.videos.find((v) => v.id === videoId);
    if (!video) throw new Error(`Video not found: ${videoId}`);
    const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
    video.progressPercent = clamped;
    video.completed = clamped >= 95;
    this.persistState(state);
    return { ...video };
  }

  async listNotifications(): Promise<FrontendNotification[]> {
    return this.loadState().notifications;
  }

  async markNotificationRead(notificationId: string): Promise<void> {
    const state = this.loadState();
    const target = state.notifications.find((n) => n.id === notificationId);
    if (target) target.read = true;
    this.persistState(state);
  }

  async markAllNotificationsRead(): Promise<void> {
    const state = this.loadState();
    state.notifications.forEach((n) => {
      n.read = true;
    });
    this.persistState(state);
  }

  async listSubscriptionPlans(pathway?: NclexPathwayId): Promise<FrontendSubscriptionPlan[]> {
    const plans = this.loadState().plans;
    return pathway ? plans.filter((p) => p.pathway === pathway) : plans;
  }

  async activateSimulatedPlan(planId: string): Promise<FrontendUserProfile> {
    const state = this.loadState();
    const plan = state.plans.find((p) => p.id === planId);
    if (!plan) throw new Error(`Plan not found: ${planId}`);
    const base = state.activeUser ?? structuredClone(DEV_USER_PROFILES.learner_rn);
    base.planName = `${plan.name} (Dev Preview)`;
    base.planStatus = "active";
    base.planRenewsOn = "2027-06-01";
    state.activeUser = base;
    this.persistState(state);
    return { ...base };
  }

  async listSecuritySessions(): Promise<FrontendSecuritySession[]> {
    return this.loadState().sessions;
  }

  async revokeSecuritySession(sessionId: string): Promise<void> {
    const state = this.loadState();
    state.sessions = state.sessions.filter((s) => s.id !== sessionId || s.isCurrent);
    this.persistState(state);
  }

  async submitSupportTicket(input: {
    subject: string;
    category: FrontendSupportTicket["category"];
    message: string;
  }): Promise<FrontendSupportTicket> {
    const state = this.loadState();
    const ticket: FrontendSupportTicket = {
      id: `TKT-DEV-${Date.now().toString().slice(-5)}`,
      subject: input.subject.trim(),
      category: input.category,
      message: input.message.trim(),
      status: "submitted_dev_simulation",
      createdAt: new Date().toISOString(),
    };
    state.tickets.unshift(ticket);
    this.persistState(state);
    return ticket;
  }

  async listAdminUsers(): Promise<FrontendAdminUser[]> {
    return this.loadState().adminUsers;
  }

  async listAuditEvents(): Promise<FrontendAuditEvent[]> {
    return this.loadState().auditEvents;
  }

  async resetDevState(): Promise<void> {
    const fresh = buildDefaultState();
    this.persistState(fresh);
  }
}
