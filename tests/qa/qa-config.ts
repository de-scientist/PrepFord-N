/**
 * Four-identity QA configuration model for PrepFord-N.
 *
 * Supports four independent learner identities:
 *   1. rn_free       (NCLEX_RN, Free)
 *   2. rn_subscribed (NCLEX_RN, Subscribed)
 *   3. pn_free       (NCLEX_PN, Free)
 *   4. pn_subscribed (NCLEX_PN, Subscribed)
 *
 * Security guarantees:
 * - Never prints, logs, or serializes password values.
 * - Reports missing/invalid configuration by variable name only.
 * - Never silently falls back between RN and PN, or between Free and Subscribed.
 */

export type QaIdentityId =
  | "rn_free"
  | "rn_subscribed"
  | "pn_free"
  | "pn_subscribed";

export type QaPathway = "NCLEX_RN" | "NCLEX_PN";
export type QaSubscriptionTier = "free" | "subscribed";

export interface QaIdentitySpec {
  id: QaIdentityId;
  label: string;
  pathway: QaPathway;
  tier: QaSubscriptionTier;
  emailVar: string;
  passwordVar: string;
  legacyEmailVar?: string;
  legacyPasswordVar?: string;
}

export const QA_IDENTITY_SPECS: readonly QaIdentitySpec[] = [
  {
    id: "rn_free",
    label: "RN Free",
    pathway: "NCLEX_RN",
    tier: "free",
    emailVar: "PREPFORD_QA_RN_FREE_EMAIL",
    passwordVar: "PREPFORD_QA_RN_FREE_PASSWORD",
    legacyEmailVar: "PREPFORD_QA_RN_EMAIL",
    legacyPasswordVar: "PREPFORD_QA_RN_PASSWORD",
  },
  {
    id: "rn_subscribed",
    label: "RN Subscribed",
    pathway: "NCLEX_RN",
    tier: "subscribed",
    emailVar: "PREPFORD_QA_RN_SUBSCRIBED_EMAIL",
    passwordVar: "PREPFORD_QA_RN_SUBSCRIBED_PASSWORD",
  },
  {
    id: "pn_free",
    label: "PN Free",
    pathway: "NCLEX_PN",
    tier: "free",
    emailVar: "PREPFORD_QA_PN_FREE_EMAIL",
    passwordVar: "PREPFORD_QA_PN_FREE_PASSWORD",
    legacyEmailVar: "PREPFORD_QA_PN_EMAIL",
    legacyPasswordVar: "PREPFORD_QA_PN_PASSWORD",
  },
  {
    id: "pn_subscribed",
    label: "PN Subscribed",
    pathway: "NCLEX_PN",
    tier: "subscribed",
    emailVar: "PREPFORD_QA_PN_SUBSCRIBED_EMAIL",
    passwordVar: "PREPFORD_QA_PN_SUBSCRIBED_PASSWORD",
  },
] as const;

export const QA_SUPPORT_DESTINATION_VAR = "PREPFORD_QA_SUPPORT_DESTINATION";
export const QA_BASE_URL_VAR = "PREPFORD_QA_BASE_URL";
export const QA_CHROME_PATH_VAR = "PREPFORD_QA_CHROME_PATH";
export const QA_MODE_VAR = "PREPFORD_QA_MODE";
export const QA_STORAGE_STATE_VAR = "PREPFORD_QA_STORAGE_STATE";
export const DEFAULT_QA_STORAGE_STATE_PATH = ".tmp-qa/auth-session.json";

export type QaStrategyMode = "single_account" | "four_identity";

export interface QaIdentityResolution {
  id: QaIdentityId;
  label: string;
  pathway: QaPathway;
  tier: QaSubscriptionTier;
  configured: boolean;
  source: "primary" | "legacy_alias" | "missing" | "invalid";
  missingVars: string[];
  errors: string[];
  /** Non-secret diagnostic metadata only; email is redacted in public reports if needed. */
  emailConfigured: boolean;
  passwordConfigured: boolean;
}

export interface QaResolvedCredentials {
  id: QaIdentityId;
  pathway: QaPathway;
  tier: QaSubscriptionTier;
  email: string;
  password: string;
}

export interface QaConfigAudit {
  mode: QaStrategyMode;
  baseUrl: string;
  baseUrlValid: boolean;
  storageStatePath: string;
  supportDestinationConfigured: boolean;
  supportDestinationErrors: string[];
  identities: QaIdentityResolution[];
  duplicateIdentityEmails: boolean;
  allIdentitiesConfigured: boolean;
  hasAnyFreeIdentityConfigured: boolean;
  hasAnySubscribedIdentityConfigured: boolean;
  errors: string[];
}

function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("<") && trimmed.endsWith(">")) return true;
  if (/^(changeme|todo|replace|placeholder|none|null|undefined)$/i.test(trimmed)) {
    return true;
  }
  return false;
}

function isValidEmailFormat(value: string): boolean {
  const trimmed = value.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return false;
  const domain = trimmed.slice(atIndex + 1);
  return domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
}

function readVar(
  env: Record<string, string | undefined>,
  name: string
): string | undefined {
  const raw = env[name];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function resolveQaIdentityCredentials(
  id: QaIdentityId,
  env: Record<string, string | undefined> = process.env
): { resolution: QaIdentityResolution; credentials: QaResolvedCredentials | null } {
  const spec = QA_IDENTITY_SPECS.find((s) => s.id === id);
  if (!spec) {
    throw new Error(`Unknown QA identity: ${String(id)}`);
  }

  const primaryEmail = readVar(env, spec.emailVar);
  const primaryPassword = readVar(env, spec.passwordVar);
  const legacyEmail = spec.legacyEmailVar ? readVar(env, spec.legacyEmailVar) : undefined;
  const legacyPassword = spec.legacyPasswordVar
    ? readVar(env, spec.legacyPasswordVar)
    : undefined;

  const hasPrimaryAny = Boolean(primaryEmail || primaryPassword);
  const hasLegacyAny = Boolean(legacyEmail || legacyPassword);

  let chosenEmail = primaryEmail;
  let chosenPassword = primaryPassword;
  let activeEmailVar = spec.emailVar;
  let activePasswordVar = spec.passwordVar;
  let source: QaIdentityResolution["source"] = "primary";

  if (!hasPrimaryAny && hasLegacyAny && spec.legacyEmailVar && spec.legacyPasswordVar) {
    chosenEmail = legacyEmail;
    chosenPassword = legacyPassword;
    activeEmailVar = spec.legacyEmailVar;
    activePasswordVar = spec.legacyPasswordVar;
    source = "legacy_alias";
  }

  const missingVars: string[] = [];
  const errors: string[] = [];

  if (!chosenEmail || isPlaceholder(chosenEmail)) {
    missingVars.push(activeEmailVar);
    if (chosenEmail && isPlaceholder(chosenEmail)) {
      errors.push(`${activeEmailVar} contains a placeholder value`);
    }
  } else if (!isValidEmailFormat(chosenEmail)) {
    errors.push(`${activeEmailVar} is not a valid email address`);
  }

  if (!chosenPassword || isPlaceholder(chosenPassword)) {
    missingVars.push(activePasswordVar);
    if (chosenPassword && isPlaceholder(chosenPassword)) {
      errors.push(`${activePasswordVar} contains a placeholder value`);
    }
  }

  const emailConfigured = Boolean(
    chosenEmail && !isPlaceholder(chosenEmail) && isValidEmailFormat(chosenEmail)
  );
  const passwordConfigured = Boolean(chosenPassword && !isPlaceholder(chosenPassword));
  const configured = emailConfigured && passwordConfigured && errors.length === 0;

  if (!configured) {
    source = errors.length > 0 && missingVars.length === 0 ? "invalid" : "missing";
  }

  const resolution: QaIdentityResolution = {
    id: spec.id,
    label: spec.label,
    pathway: spec.pathway,
    tier: spec.tier,
    configured,
    source,
    missingVars,
    errors,
    emailConfigured,
    passwordConfigured,
  };

  const credentials =
    configured && chosenEmail && chosenPassword
      ? {
          id: spec.id,
          pathway: spec.pathway,
          tier: spec.tier,
          email: chosenEmail,
          password: chosenPassword,
        }
      : null;

  return { resolution, credentials };
}

export function auditQaConfiguration(
  env: Record<string, string | undefined> = process.env,
  explicitMode?: QaStrategyMode
): QaConfigAudit {
  const rawMode = readVar(env, QA_MODE_VAR)?.toLowerCase();
  const mode: QaStrategyMode =
    explicitMode ?? (rawMode === "four_identity" ? "four_identity" : "single_account");
  const storageStatePath = readVar(env, QA_STORAGE_STATE_VAR) || DEFAULT_QA_STORAGE_STATE_PATH;

  const rawBaseUrl = readVar(env, QA_BASE_URL_VAR) || "http://127.0.0.1:3000";
  let baseUrlValid = false;
  try {
    const parsed = new URL(rawBaseUrl);
    baseUrlValid = parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    baseUrlValid = false;
  }
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");

  const supportDest = readVar(env, QA_SUPPORT_DESTINATION_VAR);
  const supportDestinationErrors: string[] = [];
  let supportDestinationConfigured = false;
  if (!supportDest) {
    supportDestinationErrors.push(`${QA_SUPPORT_DESTINATION_VAR} is not set`);
  } else if (isPlaceholder(supportDest)) {
    supportDestinationErrors.push(
      `${QA_SUPPORT_DESTINATION_VAR} contains a placeholder value`
    );
  } else if (!isValidEmailFormat(supportDest)) {
    supportDestinationErrors.push(
      `${QA_SUPPORT_DESTINATION_VAR} must be a valid authorized QA email address`
    );
  } else {
    supportDestinationConfigured = true;
  }

  const resolutions: QaIdentityResolution[] = [];
  const seenEmails = new Map<string, QaIdentityId>();
  let duplicateIdentityEmails = false;
  const errors: string[] = [];

  if (!baseUrlValid) {
    errors.push(`${QA_BASE_URL_VAR} is not a valid http/https URL`);
  }

  for (const spec of QA_IDENTITY_SPECS) {
    const { resolution, credentials } = resolveQaIdentityCredentials(spec.id, env);
    resolutions.push(resolution);
    if (credentials) {
      const normalized = credentials.email.toLowerCase();
      const existing = seenEmails.get(normalized);
      if (existing) {
        duplicateIdentityEmails = true;
        errors.push(
          `Identity ${spec.id} shares an email with ${existing}; all four QA identities must be independent accounts`
        );
      } else {
        seenEmails.set(normalized, spec.id);
      }
    }
  }

  const allIdentitiesConfigured =
    resolutions.every((r) => r.configured) && !duplicateIdentityEmails;
  const hasAnyFreeIdentityConfigured = resolutions.some(
    (r) => r.tier === "free" && r.configured
  );
  const hasAnySubscribedIdentityConfigured = resolutions.some(
    (r) => r.tier === "subscribed" && r.configured
  );

  return {
    mode,
    baseUrl,
    baseUrlValid,
    storageStatePath,
    supportDestinationConfigured,
    supportDestinationErrors,
    identities: resolutions,
    duplicateIdentityEmails,
    allIdentitiesConfigured,
    hasAnyFreeIdentityConfigured,
    hasAnySubscribedIdentityConfigured,
    errors,
  };
}
