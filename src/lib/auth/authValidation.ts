// src/lib/auth/authValidation.ts
// Shared client-side validation helpers aligned with the PrepFord-N / Castoline auth contract.

export interface ValidationResult {
  valid: boolean;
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
