// src/lib/config/backendTransport.ts
// Centralized backend transport URL validation and redirect safety policy.
// Pure module (no secret values, no hardcoded backend endpoints).

export const APPROVED_LOCAL_HTTP_HOSTS = new Set<string>([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
]);

export interface BackendUrlValidationOptions {
  /** Override production enforcement (defaults to process.env.NODE_ENV === "production"). */
  isProduction?: boolean;
  /**
   * When false (default), plain HTTP is only allowed for APPROVED_LOCAL_HTTP_HOSTS
   * in non-production environments. Never honored when isProduction is true.
   */
  allowRemoteHttpInDev?: boolean;
}

export interface BackendTransportStatus {
  configured: boolean;
  protocol: "https:" | "http:" | "invalid" | "unconfigured";
  isHttps: boolean;
  isLocalHost: boolean;
  productionCompliant: boolean;
}

/**
 * Returns true if the given hostname is an approved local loopback host.
 */
export function isApprovedLocalHost(hostname: string): boolean {
  return APPROVED_LOCAL_HTTP_HOSTS.has(hostname.toLowerCase());
}

/**
 * Validates and normalizes a backend base URL according to PrepFord-N transport security policy:
 * 1. Production backend URLs MUST use HTTPS (plain HTTP is always rejected).
 * 2. Local development / test environments may use HTTP for approved loopback hosts
 *    (localhost, 127.0.0.1, ::1) or controlled dev endpoints when explicitly permitted.
 * 3. Non-HTTP(S) schemes and embedded URL credentials are always rejected.
 * 4. No insecure fallback to any hardcoded HTTP endpoint is ever returned.
 */
export function validateBackendBaseUrl(
  rawUrl: string | undefined | null,
  options: BackendUrlValidationOptions = {}
): string {
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";
  const allowRemoteHttpInDev = !isProduction && Boolean(options.allowRemoteHttpInDev);

  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) {
    throw new Error(
      "Backend base URL is not configured. Set SKEW_LINE_DOTNET_BASE_URL to an approved HTTPS endpoint."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Backend base URL is malformed.");
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(
      `Backend base URL uses unsupported protocol "${parsed.protocol}". Only HTTPS is permitted in production.`
    );
  }

  if (parsed.username || parsed.password) {
    throw new Error("Backend base URL must not contain embedded credentials.");
  }

  if (parsed.protocol === "http:") {
    if (isProduction) {
      throw new Error(
        "Insecure HTTP backend base URL is prohibited in production. Configure SKEW_LINE_DOTNET_BASE_URL with a verified HTTPS endpoint."
      );
    }

    if (!isApprovedLocalHost(parsed.hostname) && !allowRemoteHttpInDev) {
      throw new Error(
        `Plain HTTP backend URL is only permitted for approved local hosts (${Array.from(
          APPROVED_LOCAL_HTTP_HOSTS
        ).join(", ")}) outside production.`
      );
    }
  }

  // Strip trailing slashes for consistent route concatenation
  return trimmed.replace(/\/+$/, "");
}

/**
 * Inspects a backend URL and returns non-sensitive transport compliance metadata.
 * Never returns the URL, host, IP address, or any secret.
 */
export function getBackendTransportStatus(
  rawUrl: string | undefined | null
): BackendTransportStatus {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) {
    return {
      configured: false,
      protocol: "unconfigured",
      isHttps: false,
      isLocalHost: false,
      productionCompliant: false,
    };
  }

  try {
    const parsed = new URL(trimmed);
    const isHttps = parsed.protocol === "https:";
    const isHttp = parsed.protocol === "http:";
    const isLocalHost = isApprovedLocalHost(parsed.hostname);
    const hasEmbeddedCreds = Boolean(parsed.username || parsed.password);

    return {
      configured: true,
      protocol: isHttps ? "https:" : isHttp ? "http:" : "invalid",
      isHttps,
      isLocalHost,
      productionCompliant: isHttps && !hasEmbeddedCreds,
    };
  } catch {
    return {
      configured: true,
      protocol: "invalid",
      isHttps: false,
      isLocalHost: false,
      productionCompliant: false,
    };
  }
}

/**
 * Verifies whether a 3xx redirect location stays on the exact same origin as the
 * intended backend request and does not downgrade HTTPS to HTTP.
 * Sensitive headers (x-site-key, x-casto-line, x-casto-badge, cookie) must never
 * be forwarded to an unrelated host or downgraded scheme.
 */
export function isSafeBackendRedirect(
  requestUrl: string,
  redirectLocation: string | null | undefined
): boolean {
  if (!redirectLocation) return false;
  try {
    const base = new URL(requestUrl);
    const target = new URL(redirectLocation, base);
    if (base.protocol === "https:" && target.protocol !== "https:") {
      return false;
    }
    return target.origin === base.origin;
  } catch {
    return false;
  }
}

/**
 * Returns true if a fetch Response represents an HTTP redirect (3xx or opaque redirect).
 */
export function isRedirectResponse(response: Pick<Response, "status" | "type">): boolean {
  return (
    response.type === "opaqueredirect" ||
    (response.status >= 300 && response.status < 400)
  );
}
