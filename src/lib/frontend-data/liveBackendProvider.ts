import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import { deriveAccountInitials } from "@/components/account/AccountIdentityMenu";
import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";
import { LiveBackendUnavailableProvider, LiveProviderUnavailableError } from "./liveGuardProvider";
import type { ProviderCapabilities } from "./provider";
import type {
  AssessmentMode,
  FrontendAssessmentAttempt,
  FrontendBookmark,
  FrontendCourse,
  FrontendFlashcardDeck,
  FrontendNotification,
  FrontendSecuritySession,
  FrontendStudyNote,
  FrontendStudyResource,
  FrontendSubject,
  FrontendSubscriptionPlan,
  FrontendUserProfile,
  FrontendVideoLecture,
  NclexPathwayId,
} from "./types";

function getSessionHeadersRecord(): Record<string, string> {
  if (typeof window === "undefined") return {};
  return renderSystemSessionHeaders() as Record<string, string>;
}

function hasActiveSessionHeaders(): boolean {
  const h = getSessionHeadersRecord();
  return Boolean(h["x-casto-line"] && h["x-casto-badge"]);
}

function extractArray(payload: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object");
  }
  if (!payload || typeof payload !== "object") return [];
  const obj = payload as Record<string, unknown>;
  for (const key of keys) {
    const val = obj[key];
    if (Array.isArray(val)) {
      return val.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object");
    }
    if (val && typeof val === "object") {
      const nested = extractArray(val, keys);
      if (nested.length > 0) return nested;
    }
  }
  return [];
}

async function fetchJson(url: string, init?: RequestInit): Promise<{ status: number; data: unknown }> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...getSessionHeadersRecord(),
    ...(init?.headers as Record<string, string> | undefined),
  };

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

async function fetchJsonWithRetry(
  url: string,
  init?: RequestInit
): Promise<{ status: number; data: unknown }> {
  try {
    const first = await fetchJson(url, init);
    if (first.status >= 500) {
      await new Promise((r) => setTimeout(r, 250));
      return await fetchJson(url, init);
    }
    return first;
  } catch {
    await new Promise((r) => setTimeout(r, 250));
    return await fetchJson(url, init);
  }
}

/**
 * Backend-authoritative data provider for PrepFord-N learner dashboards.
 * Extends LiveBackendUnavailableProvider so simulated methods (listQuestions, signInAsDevRole)
 * remain strictly fail-closed in production while real learner data is retrieved from BFF APIs.
 */
export class LiveBackendProvider extends LiveBackendUnavailableProvider {
  override readonly providerName: string = "PrepFord Live Backend Provider";
  override readonly isSimulated = false;
  override readonly capabilities: ProviderCapabilities = {
    simulatedAssessment: false,
    liveQuestionDelivery: false,
    serverAuthoritativeScoring: true,
    persistentAttemptStorage: true,
    authoritativeResultRetrieval: true,
  };

  override async getActiveUser(): Promise<FrontendUserProfile | null> {
    if (!hasActiveSessionHeaders()) return null;

    const { status, data } = await fetchJson("/api/users/user?fetchtype=current");
    if (status === 401 || status === 403) return null;
    if (status >= 500) {
      throw new Error(`Unable to load learner profile (HTTP ${status}).`);
    }
    if (status < 200 || status >= 300 || !data || typeof data !== "object") {
      return null;
    }

    const root = data as Record<string, unknown>;
    const raw = (root.user ?? root.data ?? root) as Record<string, unknown>;
    if (!raw || typeof raw !== "object") return null;

    const fullName =
      (typeof raw.fullName === "string" && raw.fullName.trim()) ||
      (typeof raw.name === "string" && raw.name.trim()) ||
      [raw.firstName, raw.lastName].filter((v) => typeof v === "string" && v.trim()).join(" ") ||
      (typeof raw.userName === "string" && raw.userName.trim()) ||
      (typeof raw.email === "string" && raw.email.trim()) ||
      "Learner Account";

    const email = typeof raw.email === "string" ? raw.email : "";
    const declaredPathway =
      resolveNclexPathway(
        (raw.pathway ??
          raw.segment ??
          raw.programSegment ??
          raw.programGuidId ??
          raw.programId) as string | number | undefined,
        "program"
      ) ?? null;
    const resolvedPathway = declaredPathway ?? "NCLEX_RN";

    const isPn = resolvedPathway === "NCLEX_PN";
    const profileObj = (raw.profile && typeof raw.profile === "object"
      ? raw.profile
      : null) as Record<string, unknown> | null;

    return {
      id: String(raw.guidId ?? raw.id ?? raw.userGuidId ?? "current"),
      role: isPn ? "learner_pn" : "learner_rn",
      fullName,
      email,
      avatarInitials: deriveAccountInitials(fullName, email) ?? "LP",
      pathway: resolvedPathway,
      declaredPathway,
      planName: "Free Access",
      planStatus: "none",
      planRenewsOn: null,
      studyStreakDays: 0,
      targetExamDate: "",
      schoolOrProgram:
        (profileObj && typeof profileObj.about === "string" ? profileObj.about : "") ||
        (typeof raw.school === "string" ? raw.school : ""),
      preferences: {
        dailyStudyGoalMinutes: 30,
        emailReminders: Boolean(raw.emailConfirmed),
        calmTimerDefault: false,
        immediateTutorRationales: true,
        highContrastCharts: false,
      },
      isDevSimulated: false,
    };
  }

  override async listSecuritySessions(): Promise<FrontendSecuritySession[]> {
    if (!hasActiveSessionHeaders()) return [];
    const { status, data } = await fetchJson("/api/auth/session");
    if (status >= 500) {
      throw new Error(`Session verification service returned HTTP ${status}.`);
    }
    const obj = data as Record<string, unknown> | null;
    if (!obj || obj.logged_in !== true) return [];
    return [
      {
        id: "current-session",
        device:
          typeof navigator !== "undefined"
            ? navigator.userAgent.slice(0, 72)
            : "Current Browser Session",
        location: "Active Authenticated Session",
        lastActive: new Date().toISOString(),
        isCurrent: true,
      },
    ];
  }

  override async updateUserProfile(): Promise<FrontendUserProfile> {
    throw new LiveProviderUnavailableError(
      "Direct profile mutation from this form is not yet exposed by the backend. Use Account Security settings."
    );
  }

  override async listCourses(pathway?: NclexPathwayId): Promise<FrontendCourse[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    const allRows: Record<string, unknown>[] = [];
    const seenIds = new Set<string>();
    const maxPages = 20;

    for (let page = 1; page <= maxPages; page++) {
      const { status, data } = await fetchJsonWithRetry(
        `/api/nexus/strata/learning/course?fetchtype=distinct&identifier=${encodeURIComponent(
          resolvedPathway
        )}&dynamicPage=${page}&dynamicPerPage=100`
      );
      if (status === 401 || status === 403) return [];
      if (status >= 500) {
        throw new Error(`Courses service returned HTTP ${status}.`);
      }
      const rows = extractArray(data, ["courses", "items", "data"]);
      for (const row of rows) {
        const key = String(row.guidId ?? row.id ?? `idx-${allRows.length}`);
        if (!seenIds.has(key)) {
          seenIds.add(key);
          allRows.push(row);
        }
      }

      const root = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
      const dataObj =
        root?.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : root;
      const totalPages = Number(
        dataObj?.skewTotalPages ??
          dataObj?.totalPages ??
          (dataObj?.pagination && typeof dataObj.pagination === "object"
            ? (dataObj.pagination as Record<string, unknown>).totalPages
            : 1) ??
          1
      );
      if (!Number.isFinite(totalPages) || page >= totalPages || rows.length === 0) {
        break;
      }
    }

    return allRows.map((row, idx) => ({
      id: String(row.guidId ?? row.id ?? `course-${idx}`),
      pathway: resolvedPathway,
      title: String(row.title ?? row.name ?? "Untitled Course"),
      code: String(row.code ?? row.slug ?? ""),
      description: String(row.description ?? ""),
      subjectCount: Number(row.subjectsCount ?? row.subjectCount ?? 0),
      resourceCount: Number(row.resourcesCount ?? row.resourceCount ?? 0),
      completionPercent: Number(row.completionPercent ?? row.progressPercent ?? 0),
    }));
  }

  override async listSubjects(pathway?: NclexPathwayId): Promise<FrontendSubject[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    const allRows: Record<string, unknown>[] = [];
    const seenIds = new Set<string>();
    const maxPages = 20;

    for (let page = 1; page <= maxPages; page++) {
      const { status, data } = await fetchJsonWithRetry(
        `/api/nexus/strata/learning/subject?fetchtype=distinct&identifier=${encodeURIComponent(
          resolvedPathway
        )}&dynamicPage=${page}&dynamicPerPage=100`
      );
      if (status === 401 || status === 403) return [];
      if (status >= 500) {
        throw new Error(`Subjects service returned HTTP ${status}.`);
      }
      const rows = extractArray(data, ["subjects", "items", "data"]);
      for (const row of rows) {
        const key = String(row.guidId ?? row.id ?? `idx-${allRows.length}`);
        if (!seenIds.has(key)) {
          seenIds.add(key);
          allRows.push(row);
        }
      }

      const root = data && typeof data === "object" ? (data as Record<string, unknown>) : null;
      const dataObj =
        root?.data && typeof root.data === "object" ? (root.data as Record<string, unknown>) : root;
      const totalPages = Number(
        dataObj?.skewTotalPages ??
          dataObj?.totalPages ??
          (dataObj?.pagination && typeof dataObj.pagination === "object"
            ? (dataObj.pagination as Record<string, unknown>).totalPages
            : 1) ??
          1
      );
      if (!Number.isFinite(totalPages) || page >= totalPages || rows.length === 0) {
        break;
      }
    }

    return allRows.map((row, idx) => ({
      id: String(row.guidId ?? row.id ?? `subject-${idx}`),
      courseId: String(row.courseGuidId ?? row.courseId ?? ""),
      pathway: resolvedPathway,
      title: String(row.title ?? row.name ?? "Untitled Subject"),
      description: String(row.description ?? ""),
      clientNeedCode: String(row.code ?? row.clientNeedCode ?? "SAFE_CARE"),
      questionCount: Number(row.questionsCount ?? row.questionCount ?? 0),
      resourceCount: Number(row.resourcesCount ?? row.resourceCount ?? 0),
      masteryPercent:
        typeof row.masteryPercent === "number" ? row.masteryPercent : null,
    }));
  }

  override async listStudyResources(pathway?: NclexPathwayId): Promise<FrontendStudyResource[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    if (!hasActiveSessionHeaders()) return [];
    const { status, data } = await fetchJson(
      `/api/nexus/strata/content/document?fetchtype=absolute&pathway=${encodeURIComponent(
        resolvedPathway
      )}`
    );
    if (status === 401 || status === 403) return [];
    if (status >= 500) {
      throw new Error(`Study documents service returned HTTP ${status}.`);
    }
    const rows = extractArray(data, ["documents", "items", "data"]);
    return rows.map((row, idx) => ({
      id: String(row.guidId ?? row.id ?? `doc-${idx}`),
      pathway: resolvedPathway,
      courseId: String(row.courseGuidId ?? row.courseId ?? ""),
      subjectId: String(row.subjectGuidId ?? row.subjectId ?? ""),
      clientNeedCode: String(row.clientNeedCode ?? "SAFE_CARE"),
      title: String(row.title ?? row.name ?? "Study Document"),
      topic: String(row.topic ?? row.category ?? "Clinical Reference"),
      summary: String(row.description ?? row.summary ?? ""),
      contentMarkdown: String(row.content ?? row.description ?? ""),
      learningObjectives: Array.isArray(row.learningObjectives)
        ? row.learningObjectives.map(String)
        : [],
      estimatedMinutes: Number(row.duration ?? 10),
      highYield: Boolean(row.isFeatured),
      readCompleted: false,
      bookmarked: false,
    }));
  }

  override async listAttempts(
    pathway?: NclexPathwayId,
    mode?: AssessmentMode
  ): Promise<FrontendAssessmentAttempt[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    if (!hasActiveSessionHeaders()) return [];
    const { status, data } = await fetchJson(
      `/api/nexus/strata/assessment/result?fetchtype=absolute&pathway=${encodeURIComponent(
        resolvedPathway
      )}`
    );
    if (status === 401 || status === 403) return [];
    if (status >= 500) {
      throw new Error(`Assessment results service returned HTTP ${status}.`);
    }

    const obj = data as Record<string, unknown> | null;
    let rawResults: Record<string, unknown>[] = [];
    if (obj && Array.isArray(obj.users)) {
      for (const group of obj.users) {
        if (group && typeof group === "object" && Array.isArray((group as Record<string, unknown>).results)) {
          rawResults.push(...((group as Record<string, unknown>).results as Record<string, unknown>[]));
        }
      }
    } else {
      rawResults = extractArray(data, ["results", "items", "data"]);
    }

    const mapped: FrontendAssessmentAttempt[] = rawResults.map((r, idx) => {
      const totalQuestions = Number(r.totalQuestions ?? r.questionsCount ?? 0);
      const correctCount = Number(r.correctCount ?? r.score ?? 0);
      const rawPct =
        typeof r.percentage === "number"
          ? r.percentage
          : totalQuestions > 0
            ? Math.round((correctCount / totalQuestions) * 100)
            : 0;
      const rawMode = String(r.mode ?? r.assessmentMode ?? "standalone").toLowerCase();
      const resolvedMode: AssessmentMode =
        rawMode.includes("cat") ? "cat" : rawMode.includes("rat") ? "rat" : "standalone";
      const completedAt = String(
        r.completedAt ?? r.updatedAt ?? r.createdAt ?? new Date().toISOString()
      );

      return {
        id: String(r.guidId ?? r.id ?? `attempt-${idx}`),
        pathway: resolvedPathway,
        mode: resolvedMode,
        deliveryMode: rawMode.includes("tutor") ? "tutor" : "assessment",
        title: String(r.examTitle ?? r.title ?? "Practice Assessment"),
        startedAt: String(r.startedAt ?? r.createdAt ?? completedAt),
        completedAt,
        totalQuestions,
        correctCount,
        scorePercent: Math.round(rawPct),
        durationSeconds: Number(r.durationSeconds ?? r.duration ?? 0),
        clientNeedBreakdown: [],
        questionIds: [],
        answersByQuestionId: {},
        flaggedQuestionIds: [],
        notesByQuestionId: {},
        isSimulated: false,
      };
    });

    return mode ? mapped.filter((a) => a.mode === mode) : mapped;
  }

  override async listFlashcardDecks(pathway?: NclexPathwayId): Promise<FrontendFlashcardDeck[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    if (!hasActiveSessionHeaders()) return [];
    const { status, data } = await fetchJson(
      `/api/learner/flashcards?pathway=${encodeURIComponent(resolvedPathway)}`
    );
    if (status === 401 || status === 403) return [];
    if (status >= 500) {
      throw new Error(`Flashcards service returned HTTP ${status}.`);
    }
    const decks = extractArray(data, ["decks", "data"]);
    return decks.map((d, idx) => {
      const categoryTitle = typeof d.categoryTitle === "string" ? d.categoryTitle : "";
      const difficulty = typeof d.difficulty === "string" ? d.difficulty : "";
      const fallbackDesc = [categoryTitle, difficulty].filter(Boolean).join(" · ");
      const rawCards = Array.isArray(d.cards) ? (d.cards as Record<string, unknown>[]) : [];
      return {
        id: String(d.id ?? `deck-${idx}`),
        pathway: resolvedPathway,
        title: String(d.title ?? d.name ?? "Flashcard Deck"),
        description: String(d.description ?? fallbackDesc),
        clientNeedCode: String(d.clientNeedCode ?? d.categorySlug ?? "SAFE_CARE"),
        cards: rawCards.map((c, cIdx) => ({
          id: String(c.id ?? `card-${cIdx}`),
          deckId: String(c.deckId ?? d.id ?? `deck-${idx}`),
          front: String(c.front ?? ""),
          back: String(c.back ?? ""),
          clientNeedCode: String(c.clientNeedCode ?? d.clientNeedCode ?? d.categorySlug ?? "SAFE_CARE"),
          easeFactor: Number(c.easeFactor ?? 2.5),
          intervalDays: Number(c.intervalDays ?? 0),
          repetitions: Number(c.repetitions ?? c.repetitionCount ?? 0),
          dueAt: typeof c.dueAt === "string" ? c.dueAt : new Date().toISOString(),
        })),
      };
    });
  }

  override async listNotes(): Promise<FrontendStudyNote[]> {
    return [];
  }

  override async listBookmarks(): Promise<FrontendBookmark[]> {
    return [];
  }

  override async listVideos(): Promise<FrontendVideoLecture[]> {
    return [];
  }

  override async listNotifications(): Promise<FrontendNotification[]> {
    return [];
  }

  override async markNotificationRead(): Promise<void> {}

  override async markAllNotificationsRead(): Promise<void> {}

  override async listSubscriptionPlans(
    pathway?: NclexPathwayId
  ): Promise<FrontendSubscriptionPlan[]> {
    const resolvedPathway = pathway ?? "NCLEX_RN";
    const { status, data } = await fetchJson(
      `/api/nexus/dominion/subscription/item?fetchtype=distinct&parentName=${encodeURIComponent(
        resolvedPathway
      )}&parentTableName=program`
    );
    if (status === 401 || status === 403) return [];
    if (status >= 500) {
      throw new Error(`Subscription plans service returned HTTP ${status}.`);
    }
    const rows = extractArray(data, ["items", "packages", "data"]);
    return rows.map((row, idx) => {
      const cycleRaw = String(row.durationLabel ?? row.billingCycle ?? "month").toLowerCase();
      const interval: FrontendSubscriptionPlan["interval"] = cycleRaw.includes("biannual") || cycleRaw.includes("6")
        ? "biannual"
        : cycleRaw.includes("quarter") || cycleRaw.includes("3")
          ? "quarter"
          : "month";
      return {
        id: String(row.guidId ?? row.id ?? `plan-${idx}`),
        pathway: resolvedPathway,
        name: String(row.name ?? row.title ?? "Subscription Plan"),
        interval,
        priceUsd: Number(row.price ?? row.amount ?? 0),
        popular: Boolean(row.isFeatured),
        features: Array.isArray(row.features) ? row.features.map(String) : [],
      };
    });
  }
}
