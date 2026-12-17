// src/lib/auth/authValidation.ts
// Shared client-side validation helpers aligned with the PrepFord-N / Castoline auth contract.

import { resolveNclexPathway } from "@/lib/config/nclexProgramIdentity";

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export type LoginPathwayChoice = "NCLEX_RN" | "NCLEX_PN";

export interface PostLoginValidationResult {
  allowed: boolean;
  destination: string;
  authorizedPathway: LoginPathwayChoice | null;
  error?: string;
}

/**
 * Full name must contain at least two meaningful words (each with at least 2 alphanumeric chars).
 */
export function validateFullName(raw: string): ValidationResult {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter your full name (first and last name)." };
  }
  const meaningfulWords = trimmed
    .split(/\s+/)
    .filter((word) => word.replace(/[^a-zA-Z0-9\u00C0-\u024F'-]/g, "").length >= 2);

  if (meaningfulWords.length < 2) {
    return {
      valid: false,
      error: "Please enter your full name with at least two meaningful words (e.g., Jane Doe).",
    };
  }
  return { valid: true };
}

/**
 * Email validation with specific, understandable feedback and no restrictive domain allowlist.
 */
export function validateEmail(raw: string): ValidationResult {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter your email address." };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: "Email address cannot contain spaces." };
  }
  const atIndex = trimmed.indexOf("@");
  if (atIndex === -1) {
    return { valid: false, error: "Email address must include an '@' symbol." };
  }
  if (trimmed.indexOf("@", atIndex + 1) !== -1) {
    return { valid: false, error: "Email address cannot contain multiple '@' symbols." };
  }
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!local) {
    return { valid: false, error: "Please enter the part of your email before the '@' symbol." };
  }
  if (!domain || !domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) {
    return { valid: false, error: "Please enter a valid email domain (for example, name@example.com)." };
  }
  const tld = domain.split(".").pop() ?? "";
  if (tld.length < 2) {
    return { valid: false, error: "Please enter a valid top-level domain (for example, .com, .edu, .org)." };
  }
  return { valid: true };
}

/**
 * Password validation matching the hosted Castoline backend contract (min 6 characters).
 */
export function validatePassword(raw: string): ValidationResult {
  if (!raw) {
    return { valid: false, error: "Please enter a password." };
  }
  if (raw.length < 6) {
    return { valid: false, error: "Password must be at least 6 characters long." };
  }
  return { valid: true };
}

/**
 * Ensures post-login return navigation stays strictly on-origin and never allows open redirects.
 */
export function resolveSafeReturnPath(
  candidate: string | null | undefined,
  fallback = "/pages/entrance"
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.startsWith("/auth/login") ||
    trimmed.startsWith("/auth/register")
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Validates the learner's selected login pathway against the authoritative
 * /api/auth/session response and resolves the direct dashboard destination.
 * Never treats frontend selection as proof of entitlement when the backend
 * identity declares a conflicting or restricted pathway.
 */
export function resolvePostLoginDestination(input: {
  selectedPathway: LoginPathwayChoice;
  explicitReturnPath?: string | null;
  sessionData: unknown;
}): PostLoginValidationResult {
  const defaultDashboard =
    input.selectedPathway === "NCLEX_PN" ? "/dashboards/nclex-pn" : "/dashboards/nclex-rn";

  const raw =
    input.sessionData && typeof input.sessionData === "object"
      ? (input.sessionData as Record<string, unknown>)
      : null;

  const userRecord = (
    raw?.user ??
    raw?.data ??
    (raw && (raw.id || raw.guidId || raw.email) ? raw : null)
  ) as Record<string, unknown> | null;

  const isVerified = Boolean(raw?.logged_in === true || userRecord);
  if (!isVerified) {
    return {
      allowed: false,
      destination: "/auth/login",
      authorizedPathway: null,
      error: "Sign-in session could not be verified. Please try again.",
    };
  }

  // Check multi-pathway entitlement arrays if provided by backend
  const rawEntitlements =
    userRecord?.entitledPathways ?? userRecord?.pathways ?? userRecord?.programs;
  if (Array.isArray(rawEntitlements) && rawEntitlements.length > 0) {
    const entitled = rawEntitlements
      .map((item) => {
        if (typeof item === "string" || typeof item === "number") {
          return resolveNclexPathway(item, "program");
        }
        if (item && typeof item === "object") {
          const rec = item as Record<string, unknown>;
          return resolveNclexPathway(
            (rec.pathway ?? rec.segment ?? rec.programGuidId ?? rec.programId ?? rec.id) as
              | string
              | number
              | undefined,
            "program"
          );
        }
        return null;
      })
      .filter((p): p is LoginPathwayChoice => p === "NCLEX_RN" || p === "NCLEX_PN");

    if (entitled.length > 0 && !entitled.includes(input.selectedPathway)) {
      const authorized = entitled[0];
      const authorizedLabel = authorized === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN";
      return {
        allowed: false,
        destination:
          authorized === "NCLEX_PN" ? "/dashboards/nclex-pn" : "/dashboards/nclex-rn",
        authorizedPathway: authorized,
        error: `Your account is authorized for ${authorizedLabel} only. Please select ${authorizedLabel} to continue.`,
      };
    }
  }

  // Check single declared pathway/program on the backend user record
  const declaredPathway = userRecord
    ? resolveNclexPathway(
        (userRecord.pathway ??
          userRecord.segment ??
          userRecord.programSegment ??
          userRecord.programGuidId ??
          userRecord.programId) as string | number | undefined,
        "program"
      )
    : null;

  if (declaredPathway && declaredPathway !== input.selectedPathway) {
    const authorizedLabel = declaredPathway === "NCLEX_PN" ? "NCLEX-PN" : "NCLEX-RN";
    return {
      allowed: false,
      destination:
        declaredPathway === "NCLEX_PN" ? "/dashboards/nclex-pn" : "/dashboards/nclex-rn",
      authorizedPathway: declaredPathway,
      error: `Your account is registered for ${authorizedLabel}. Please select ${authorizedLabel} or sign in with an entitled account.`,
    };
  }

  const trimmedExplicit = input.explicitReturnPath?.trim() ?? "";
  const isRedundantEntrance =
    trimmedExplicit === "" ||
    trimmedExplicit === "/pages/entrance" ||
    trimmedExplicit.startsWith("/pages/entrance?");

  const destination = isRedundantEntrance
    ? defaultDashboard
    : resolveSafeReturnPath(trimmedExplicit, defaultDashboard);

  return {
    allowed: true,
    destination,
    authorizedPathway: input.selectedPathway,
  };
}
