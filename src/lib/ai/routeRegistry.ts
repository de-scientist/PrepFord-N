import type { NclexPathwayId, PathwaySlug } from "@/lib/frontend-data/types";

export const PREPFORD_SITE_URL = "https://www.prepford.com";

export interface PrepFordDestination {
  id: string;
  label: string;
  path: string;
  canonicalUrl: string;
  description: string;
  pathway: NclexPathwayId | "shared";
  requiresAuth: boolean;
}

export type ResolvedAiLink =
  | { kind: "internal"; href: string; defaultLabel?: string }
  | { kind: "external"; href: string }
  | {
      kind: "blocked";
      reason:
        | "unsafe-protocol"
        | "malformed"
        | "restricted-route"
        | "cross-pathway"
        | "unknown-route"
        | "unauthenticated";
    };

function toCanonicalUrl(path: string): string {
  return `${PREPFORD_SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function buildPathwayDestinations(pathway: NclexPathwayId): PrepFordDestination[] {
  const slug: PathwaySlug = pathway === "NCLEX_PN" ? "nclex-pn" : "nclex-rn";
  const labelPrefix = pathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN";
  const base = `/dashboards/${slug}`;

  const entries: Array<{
    id: string;
    label: string;
    path: string;
    description: string;
  }> = [
    {
      id: "dashboard",
      label: `${labelPrefix} Dashboard`,
      path: base,
      description: "Main learner dashboard and readiness overview",
    },
    {
      id: "client-needs",
      label: `${pathway === "NCLEX_PN" ? "PN" : "RN"} Client Needs`,
      path: `${base}/vista/client-needs`,
      description: "NCLEX Client Needs domain breakdown",
    },
    {
      id: "performance",
      label: "Performance Analytics",
      path: `${base}/vista/performance`,
      description: "Scores, accuracy, and readiness trends",
    },
    {
      id: "cat",
      label: "CAT Simulator",
      path: `${base}/vista/assessment/cat`,
      description: "Computerized Adaptive Testing simulator",
    },
    {
      id: "rat",
      label: "Readiness Assessment (RAT)",
      path: `${base}/vista/assessment/rat`,
      description: "Readiness assessment and pass-likelihood check",
    },
    {
      id: "standalone",
      label: "StandAlone Practice Quiz",
      path: `${base}/vista/assessment/standalone`,
      description: "Focused topic-based practice questions",
    },
    {
      id: "exam-reports",
      label: "Exam Reports",
      path: `${base}/vista/assessment/exams/reports/absolute`,
      description: "Completed exam reports and score history",
    },
    {
      id: "study-hub",
      label: "Study Library",
      path: `${base}/vista/study/hub`,
      description: "Structured NCLEX study guides and topic library",
    },
    {
      id: "subjects",
      label: "Subjects",
      path: `${base}/vista/learning/subjects/distinct/overview`,
      description: "Nursing subjects and curriculum overview",
    },
    {
      id: "flashcards",
      label: "Flashcards",
      path: `${base}/vista/study/flashcards`,
      description: "Spaced-repetition nursing flashcards",
    },
    {
      id: "notes",
      label: "Study Notes",
      path: `${base}/vista/study/notes`,
      description: "Personal study notes workspace",
    },
    {
      id: "bookmarks",
      label: "Bookmarks",
      path: `${base}/vista/study/bookmarks`,
      description: "Saved questions and study bookmarks",
    },
    {
      id: "videos",
      label: "Video Lectures",
      path: `${base}/vista/study/videos`,
      description: "Clinical nursing video lectures",
    },
    {
      id: "community",
      label: "Community Forum",
      path: `${base}/vista/community`,
      description: "Peer nursing study discussions",
    },
    {
      id: "support",
      label: "Message Support",
      path: `${base}/vista/support`,
      description: "Learner support and feedback",
    },
    {
      id: "subscriptions",
      label: "Plans & Billing",
      path: `${base}/vista/subscriptions`,
      description: `${labelPrefix} subscription plans and billing`,
    },
    {
      id: "subscription-packages",
      label: "Subscription Packages",
      path: `${base}/vista/subscriptions/packages`,
      description: `Compare ${labelPrefix} subscription packages`,
    },
    {
      id: "profile",
      label: "Profile & Settings",
      path: `${base}/vista/profile`,
      description: "Learner profile and account settings",
    },
  ];

  return entries.map((e) => ({
    ...e,
    canonicalUrl: toCanonicalUrl(e.path),
    pathway,
    requiresAuth: true,
  }));
}

export const SHARED_PUBLIC_DESTINATIONS: readonly PrepFordDestination[] = [
  {
    id: "home",
    label: "PrepFord Home",
    path: "/",
    canonicalUrl: toCanonicalUrl("/"),
    description: "Main PrepFord landing page",
    pathway: "shared",
    requiresAuth: false,
  },
  {
    id: "nclex-rn-public",
    label: "NCLEX-RN Overview",
    path: "/nclex-rn",
    canonicalUrl: toCanonicalUrl("/nclex-rn"),
    description: "NCLEX-RN program overview",
    pathway: "shared",
    requiresAuth: false,
  },
  {
    id: "nclex-pn-public",
    label: "NCLEX-PN Overview",
    path: "/nclex-pn",
    canonicalUrl: toCanonicalUrl("/nclex-pn"),
    description: "NCLEX-PN program overview",
    pathway: "shared",
    requiresAuth: false,
  },
  {
    id: "login",
    label: "Sign In",
    path: "/auth/login",
    canonicalUrl: toCanonicalUrl("/auth/login"),
    description: "Sign in to your PrepFord account",
    pathway: "shared",
    requiresAuth: false,
  },
  {
    id: "register",
    label: "Create Account",
    path: "/auth/register",
    canonicalUrl: toCanonicalUrl("/auth/register"),
    description: "Register for a PrepFord learner account",
    pathway: "shared",
    requiresAuth: false,
  },
];

const ALL_RN_DESTINATIONS = buildPathwayDestinations("NCLEX_RN");
const ALL_PN_DESTINATIONS = buildPathwayDestinations("NCLEX_PN");

const ALL_VERIFIED_DESTINATIONS: readonly PrepFordDestination[] = [
  ...ALL_RN_DESTINATIONS,
  ...ALL_PN_DESTINATIONS,
  ...SHARED_PUBLIC_DESTINATIONS,
];

const VERIFIED_BY_PATH = new Map<string, PrepFordDestination>(
  ALL_VERIFIED_DESTINATIONS.map((d) => [d.path, d])
);

/**
 * Returns verified PrepFord destinations for the active pathway.
 * Unauthenticated learners only receive public destinations.
 */
export function getPrepFordDestinations(
  pathway: NclexPathwayId,
  options?: { authenticated?: boolean }
): PrepFordDestination[] {
  const authenticated = options?.authenticated ?? true;
  const pathwayDests =
    pathway === "NCLEX_PN" ? ALL_PN_DESTINATIONS : ALL_RN_DESTINATIONS;

  if (!authenticated) {
    return [...SHARED_PUBLIC_DESTINATIONS];
  }
  return [...pathwayDests, ...SHARED_PUBLIC_DESTINATIONS];
}

/**
 * Builds the formatted destination list for the PrepFord AI system prompt.
 */
export function buildPrepFordDestinationGuide(
  pathway: NclexPathwayId,
  options?: { authenticated?: boolean }
): string {
  return getPrepFordDestinations(pathway, options)
    .map((d) => `  * [${d.label}](${d.path}) — ${d.description}`)
    .join("\n");
}

/**
 * Validates that a URL uses an explicit safe protocol (http/https) or safe relative path.
 * Blocks `javascript:`, `data:`, `vbscript:`, `file:`, and protocol-relative `//` URLs.
 */
export function sanitizePrepFordHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Reject malformed or non-slash relative URLs
  }
  return null;
}

function normalizeInternalPath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function isPrepFordOrigin(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === "www.prepford.com" || lower === "prepford.com";
}

function isRestrictedPrefix(pathname: string): boolean {
  return (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/_next" ||
    pathname.startsWith("/_next/")
  );
}

/**
 * Resolves and validates any AI-generated link (Markdown href, canonical PrepFord URL,
 * or external URL) against the verified route registry and active pathway.
 */
export function resolvePrepFordAiLink(
  rawHref: string,
  activePathway?: NclexPathwayId,
  options?: { authenticated?: boolean }
): ResolvedAiLink {
  const sanitized = sanitizePrepFordHref(rawHref);
  if (!sanitized) {
    const lower = rawHref.trim().toLowerCase();
    if (/^(javascript|data|vbscript|file):/.test(lower) || lower.startsWith("//")) {
      return { kind: "blocked", reason: "unsafe-protocol" };
    }
    return { kind: "blocked", reason: "malformed" };
  }

  let internalCandidate: string | null = null;

  if (sanitized.startsWith("/")) {
    internalCandidate = sanitized;
  } else {
    try {
      const parsed = new URL(sanitized);
      if (isPrepFordOrigin(parsed.hostname)) {
        internalCandidate = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      } else {
        return { kind: "external", href: parsed.toString() };
      }
    } catch {
      return { kind: "blocked", reason: "malformed" };
    }
  }

  const [pathOnly] = internalCandidate.split(/[?#]/);
  const normalizedPath = normalizeInternalPath(pathOnly || "/");

  if (isRestrictedPrefix(normalizedPath)) {
    return { kind: "blocked", reason: "restricted-route" };
  }

  if (activePathway === "NCLEX_RN" && normalizedPath.startsWith("/dashboards/nclex-pn")) {
    return { kind: "blocked", reason: "cross-pathway" };
  }
  if (activePathway === "NCLEX_PN" && normalizedPath.startsWith("/dashboards/nclex-rn")) {
    return { kind: "blocked", reason: "cross-pathway" };
  }

  const matched = VERIFIED_BY_PATH.get(normalizedPath);
  if (!matched) {
    return { kind: "blocked", reason: "unknown-route" };
  }

  const authenticated = options?.authenticated ?? true;
  if (matched.requiresAuth && !authenticated) {
    return { kind: "blocked", reason: "unauthenticated" };
  }

  return {
    kind: "internal",
    href: internalCandidate,
    defaultLabel: matched.label,
  };
}
