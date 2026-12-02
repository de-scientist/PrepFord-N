// castoline/src/lib/api.ts
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import { validateBackendBaseUrl } from "@/lib/config/backendTransport";

// Unified Frontend API Wrapper
// -------------------------------------------------------------------------------------------------
// IMPORTANT (OPTION A — Secure Architecture):
 
// - Frontend DOES NOT generate signatures
// - Frontend DOES NOT call backend directly
// - Frontend ONLY calls Next.js API routes
// - Next.js server routes handle signing + backend selection
 
// -------------------------------------------------------------------------------------------------

const ACTIVE_BACKEND = process.env.SKEW_LINE_ACTIVE_BACKEND || "dotnet";


// Resolve backend base URL based on active backend type.
// Used by Next.js API routes (server-side), NOT directly by frontend.
// Enforces HTTPS in production via validateBackendBaseUrl() with no insecure fallback.

export function getBackendBaseUrl(): string {
  const activeBackend = process.env.SKEW_LINE_ACTIVE_BACKEND || ACTIVE_BACKEND;
  let rawUrl: string | undefined;

  switch (activeBackend) {
    case "laravel":
      rawUrl = process.env.SKEW_LINE_LARAVEL_BASE_URL?.split(",")[0];
      break;

    case "dotnet":
      rawUrl = process.env.SKEW_LINE_DOTNET_BASE_URL;
      break;

    case "fastapi":
    default:
      rawUrl = process.env.SKEW_LINE_FASTAPI_BASE_URL?.split(",")[1];
      break;
  }

  const isProduction = process.env.NODE_ENV === "production";

  // In production, always enforce strict HTTPS validation (rejects missing, malformed, or HTTP URLs).
  if (isProduction) {
    return validateBackendBaseUrl(rawUrl, { isProduction: true });
  }

  // In non-production tests where fetch is mocked and no env file is loaded,
  // preserve undefined passthrough when unset; validate whenever a value is configured.
  if (!rawUrl || !rawUrl.trim()) {
    return rawUrl as unknown as string;
  }

  return validateBackendBaseUrl(rawUrl, {
    isProduction: false,
    allowRemoteHttpInDev: process.env.NODE_ENV === "development",
  });
}

// -------------------------------------------------------------------------------------------------

// Unified frontend fetcher
// Frontend NEVER talks to backend directly
// Always calls: /api/* internal Next.js BFF routes

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryable: boolean;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    options: {
      status: number;
      code?: string;
      retryable?: boolean;
      fieldErrors?: Record<string, string[]>;
    }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code ?? `HTTP_${options.status}`;
    this.retryable =
      options.retryable ?? (options.status === 429 || options.status >= 500 || options.status === 0);
    this.fieldErrors = options.fieldErrors;
  }
}

export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
  retryable: boolean;
  requiresAuth: boolean;
  requiresSubscription: boolean;
  fieldErrors?: Record<string, string[]>;
}

const SAFE_STATUS_MESSAGES: Record<number, string> = {
  400: "Please check your input and try again.",
  401: "Your session has expired or you need to sign in to continue.",
  402: "An active subscription is required to access this learning resource.",
  403: "You do not have permission to access this resource.",
  404: "The requested resource could not be found.",
  408: "The request timed out. Please try again.",
  409: "This record conflicts with an existing entry. Please review your details.",
  422: "Some submitted fields could not be processed. Please review and try again.",
  429: "Too many requests right now. Please wait a moment and try again.",
  500: "The service encountered an unexpected issue. Please try again shortly.",
  502: "The backend service is temporarily unavailable. Please try again shortly.",
  503: "The service is temporarily undergoing maintenance. Please try again shortly.",
  504: "The backend service took too long to respond. Please try again shortly.",
};

function sanitizeUserMessage(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  // Never leak raw stack traces, SQL exceptions, or HTML pages to learners
  if (
    trimmed.startsWith("<") ||
    /System\.[A-Za-z]+Exception|at\s+[A-Za-z0-9_.]+\(|Npgsql|SqlException|StackTrace/i.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

export function normalizeApiError(err: unknown): NormalizedApiError {
  if (err instanceof ApiError) {
    return {
      status: err.status,
      code: err.code,
      message: err.message,
      retryable: err.retryable,
      requiresAuth: err.status === 401,
      requiresSubscription: err.status === 402,
      fieldErrors: err.fieldErrors,
    };
  }
  if (err instanceof Error) {
    if (err.name === "AbortError") {
      return {
        status: 408,
        code: "NETWORK_TIMEOUT",
        message: SAFE_STATUS_MESSAGES[408],
        retryable: true,
        requiresAuth: false,
        requiresSubscription: false,
      };
    }
    return {
      status: 0,
      code: "CLIENT_ERROR",
      message: sanitizeUserMessage(err.message, "Unable to complete the request. Please try again."),
      retryable: true,
      requiresAuth: false,
      requiresSubscription: false,
    };
  }
  return {
    status: 0,
    code: "UNKNOWN_ERROR",
    message: "Unable to complete the request. Please try again.",
    retryable: true,
    requiresAuth: false,
    requiresSubscription: false,
  };
}

export interface ApiFetchOptions extends RequestInit {
  timeoutMs?: number;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const isInternalApi = path.startsWith("/api");

  // Block any direct backend access
  if (path.startsWith("http://") || path.startsWith("https://")) {
    throw new Error("Direct backend calls are NOT allowed. Use /api/* internal routes.");
  }

  // Final internal API route:
  // /api/{fastapi|laravel|dotnet}/{...path}
  const backendPrefix = `/api/${ACTIVE_BACKEND}`;
  const finalPath = isInternalApi ? path : `${backendPrefix}${path}`;

  // DETECT FORMDATA
  const isFormData = options.body instanceof FormData;

  // Build headers as a real Headers object (TypeScript-safe)
  const headers = new Headers({
    ...renderSystemSessionHeaders(),
    ...(options.headers || {}),
  });

  // CRITICAL CONTENT-TYPE RULE
  if (isFormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const { timeoutMs = 25000, signal: externalSignal, ...fetchOptions } = options;
  const controller = new AbortController();
  const timeoutId =
    timeoutMs > 0 ? setTimeout(() => controller.abort(), timeoutMs) : undefined;

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", () => controller.abort(), { once: true });
    }
  }

  let res: Response;
  try {
    res = await fetch(finalPath, {
      ...fetchOptions,
      headers,
      body: fetchOptions.body,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (timeoutId) clearTimeout(timeoutId);
    if (err instanceof Error && err.name === "AbortError") {
      throw new ApiError(SAFE_STATUS_MESSAGES[408], {
        status: 408,
        code: "NETWORK_TIMEOUT",
        retryable: true,
      });
    }
    throw new ApiError("Network connection interrupted. Check your connection and try again.", {
      status: 0,
      code: "NETWORK_ERROR",
      retryable: true,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const fallbackMessage =
      SAFE_STATUS_MESSAGES[res.status] ?? `Request failed (HTTP ${res.status}).`;
    let errorMessage = fallbackMessage;
    let fieldErrors: Record<string, string[]> | undefined;

    try {
      const data = await res.json();
      if (data && typeof data === "object") {
        if (data.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
          fieldErrors = data.errors as Record<string, string[]>;
          const firstFieldMessages = Object.values(fieldErrors)
            .flat()
            .filter((m): m is string => typeof m === "string" && m.trim().length > 0);
          if (firstFieldMessages.length > 0) {
            errorMessage = sanitizeUserMessage(firstFieldMessages.join(" "), fallbackMessage);
          }
        }
        const rawCandidate = data.error ?? data.detail ?? data.message ?? data.title;
        if (!fieldErrors && rawCandidate) {
          errorMessage = sanitizeUserMessage(rawCandidate, fallbackMessage);
        }
      }
    } catch {
      // Response was not JSON; retain safe status-mapped message without logging raw payload
    }

    // Log status and route only — never log sensitive request/response bodies
    console.error(`[API ERROR] ${res.status} on ${finalPath}`);

    throw new ApiError(errorMessage, {
      status: res.status,
      fieldErrors,
    });
  }

  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(`Received an invalid response format from the server.`, {
      status: 502,
      code: "INVALID_JSON",
      retryable: false,
    });
  }
}

// -------------------------------------------------------------------------------------------------
