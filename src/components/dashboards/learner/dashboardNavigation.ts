import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";
import type {
  NclexPathwayId,
  PathwaySlug,
} from "@/lib/frontend-data/types";

export type DashboardNavIconKey =
  | "dashboard"
  | "client-needs"
  | "performance"
  | "cat"
  | "rat"
  | "standalone"
  | "reports"
  | "study-hub"
  | "subjects"
  | "flashcards"
  | "notes"
  | "bookmarks"
  | "videos"
  | "cheat-sheets"
  | "schedule"
  | "qotd"
  | "case-studies"
  | "question-types"
  | "ai"
  | "community"
  | "support"
  | "plans"
  | "profile";

export interface DashboardNavItem {
  id: string;
  label: string;
  href?: string;
  activeMatchPrefixes?: string[];
  action?: "open-ai";
  icon: DashboardNavIconKey;
  badge?: string;
}

export interface DashboardNavGroup {
  id: string;
  label: string;
  items: DashboardNavItem[];
}

export interface PathwayResolutionState {
  status: "loading" | "resolved" | "unresolved";
  pathway: NclexPathwayId | null;
  source: "session" | "dev-preview" | "none";
}

function resolveExplicitProgramId(programId: unknown): NclexPathwayId | null {
  if (programId === null || programId === undefined) return null;
  const num = Number(programId);
  if (!Number.isNaN(num)) {
    if (num === 8 || num === 9) return "NCLEX_RN";
    if (num === 6 || num === 7) return "NCLEX_PN";
  }
  return resolveNclexPathway(programId as string | number, "program");
}

/**
 * Resolves the active learner pathway from the authoritative session/user context.
 * Never silently defaults to RN or PN when unresolved in production.
 */
export function resolveDashboardPathway(input: {
  loading: boolean;
  user: { pathway?: NclexPathwayId | null } | null;
  programId?: number | string | null;
  authenticated?: boolean;
  isSimulated: boolean;
  routePathwaySlug?: PathwaySlug;
}): PathwayResolutionState {
  if (input.loading && !input.user && !input.authenticated) {
    return { status: "loading", pathway: null, source: "none" };
  }

  const fromUser =
    input.user?.pathway ??
    resolveExplicitProgramId(input.programId);

  if (fromUser === "NCLEX_RN" || fromUser === "NCLEX_PN") {
    return {
      status: "resolved",
      pathway: fromUser,
      source: input.user || input.authenticated ? "session" : "dev-preview",
    };
  }

  // When /api/auth/session confirms an authenticated learner (HTTP 200, logged_in: true)
  // and the backend user record does not carry a conflicting pathway field,
  // resolve to the validated dashboard route pathway.
  if (input.authenticated && input.routePathwaySlug) {
    return {
      status: "resolved",
      pathway: input.routePathwaySlug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN",
      source: "session",
    };
  }

  if (input.isSimulated && input.routePathwaySlug) {
    return {
      status: "resolved",
      pathway: input.routePathwaySlug === "nclex-pn" ? "NCLEX_PN" : "NCLEX_RN",
      source: "dev-preview",
    };
  }

  return { status: "unresolved", pathway: null, source: "none" };
}

export function getPathwayMetadata(pathway: NclexPathwayId): {
  slug: PathwaySlug;
  shortLabel: string;
  fullLabel: string;
  frameworkLabel: string;
} {
  if (pathway === "NCLEX_PN") {
    return {
      slug: "nclex-pn",
      shortLabel: "NCLEX-PN",
      fullLabel: "Practical Nurse (PN)",
      frameworkLabel: "4-Step Procedural Care",
    };
  }
  return {
    slug: "nclex-rn",
    shortLabel: "NCLEX-RN",
    fullLabel: "Registered Nurse (RN)",
    frameworkLabel: "6-Step Clinical Judgment",
  };
}

/**
 * Returns the pathway-aware grouped navigation items.
 * Every destination corresponds to a verified route in src/app/dashboards/{slug}/.
 */
export function getDashboardNavGroups(
  pathway: NclexPathwayId,
  options?: { subscriptionTier?: string | null }
): DashboardNavGroup[] {
  const slug: PathwaySlug = pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
  const base = `/dashboards/${slug}`;
  const isRn = pathway === "NCLEX_RN";
  const hasPaidPlan =
    Boolean(options?.subscriptionTier) &&
    options?.subscriptionTier !== "free";

  return [
    {
      id: "overview",
      label: "Overview",
      items: [
        {
          id: "dashboard-home",
          label: "Dashboard",
          href: base,
          icon: "dashboard",
        },
        {
          id: "client-needs",
          label: isRn ? "RN Client Needs" : "PN Client Needs",
          href: `${base}/vista/client-needs`,
          icon: "client-needs",
        },
        {
          id: "performance",
          label: "Performance",
          href: `${base}/vista/performance`,
          icon: "performance",
        },
      ],
    },
    {
      id: "assessments",
      label: "Assessments",
      items: [
        {
          id: "cat",
          label: "CAT Simulator",
          href: `${base}/vista/assessment/cat`,
          icon: "cat",
        },
        {
          id: "rat",
          label: "Readiness (RAT)",
          href: `${base}/vista/assessment/rat`,
          icon: "rat",
        },
        {
          id: "standalone",
          label: "StandAlone Quiz",
          href: `${base}/vista/assessment/standalone`,
          icon: "standalone",
        },
        {
          id: "exam-reports",
          label: "Exam Reports",
          href: `${base}/vista/assessment/exams/reports/absolute`,
          activeMatchPrefixes: [
            `${base}/vista/assessment/exams/reports`,
            `${base}/vista/assessment/exams/results`,
          ],
          icon: "reports",
        },
      ],
    },
    {
      id: "study",
      label: "Study & Prep",
      items: [
        {
          id: "study-hub",
          label: "Study Library",
          href: `${base}/vista/study/hub`,
          icon: "study-hub",
        },
        {
          id: "subjects",
          label: "Subjects",
          href: `${base}/vista/learning/subjects/distinct/overview`,
          activeMatchPrefixes: [`${base}/vista/learning/subjects`],
          icon: "subjects",
        },
        {
          id: "question-types",
          label: "Question Types",
          href: `${base}/vista/study/question-types`,
          icon: "question-types",
        },
        {
          id: "case-studies",
          label: "Case Studies",
          href: `${base}/vista/study/case-studies`,
          icon: "case-studies",
        },
        {
          id: "qotd",
          label: "Question of the Day",
          href: `${base}/vista/study/question-of-the-day`,
          icon: "qotd",
        },
        {
          id: "schedule",
          label: "Study Schedule",
          href: `${base}/vista/study/schedule`,
          icon: "schedule",
        },
        {
          id: "cheat-sheets",
          label: "Cheat Sheets",
          href: `${base}/vista/study/cheat-sheets`,
          icon: "cheat-sheets",
        },
        {
          id: "flashcards",
          label: "Flashcards",
          href: `${base}/vista/study/flashcards`,
          icon: "flashcards",
        },
        {
          id: "notes",
          label: "Notes",
          href: `${base}/vista/study/notes`,
          icon: "notes",
        },
        {
          id: "bookmarks",
          label: "Bookmarks",
          href: `${base}/vista/study/bookmarks`,
          icon: "bookmarks",
        },
        {
          id: "videos",
          label: "Video Lectures",
          href: `${base}/vista/study/videos`,
          icon: "videos",
        },
      ],
    },
    {
      id: "companion",
      label: "AI & Community",
      items: [
        {
          id: "prepford-ai",
          label: "PrepFord AI",
          action: "open-ai",
          icon: "ai",
          badge: "AI",
        },
        {
          id: "community",
          label: "Community",
          href: `${base}/vista/community`,
          icon: "community",
        },
      ],
    },
    {
      id: "account",
      label: "Account & Support",
      items: [
        {
          id: "support",
          label: "Message Support",
          href: `${base}/vista/support`,
          icon: "support",
        },
        {
          id: "subscriptions",
          label: "Plans & Billing",
          href: `${base}/vista/subscriptions`,
          icon: "plans",
          badge: hasPaidPlan ? undefined : "Upgrade",
        },
        {
          id: "profile",
          label: "Profile & Settings",
          href: `${base}/vista/profile`,
          icon: "profile",
        },
      ],
    },
  ];
}

export function isNavItemActive(
  pathname: string,
  itemHref: string | undefined,
  baseHref: string,
  activeMatchPrefixes?: string[]
): boolean {
  if (!itemHref) return false;
  if (itemHref === baseHref) {
    return pathname === baseHref;
  }
  if (pathname === itemHref || pathname.startsWith(`${itemHref}/`)) {
    return true;
  }
  if (activeMatchPrefixes && activeMatchPrefixes.length > 0) {
    return activeMatchPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }
  return false;
}
