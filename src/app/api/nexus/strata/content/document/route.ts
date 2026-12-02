import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";
import {
  verifyLearnerSession,
  validateNclexPathwayParam,
  filterRecordsByLearnerPathway,
  type NclexPathway,
  type AuthenticatedLearner,
} from "@/lib/auth/learnerAuthorization";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const STRATA_NAME = "document";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_NAME}`;

/**
 * Strips raw backend host/IP URLs from document payloads so private backend origins
 * and credentials are never leaked to the browser; rewrites safe relative paths to /api/media/.
 */
function sanitizeDocumentRecord(doc: Record<string, unknown>): Record<string, unknown> {
  const sanitized = { ...doc };
  const pathFields = ["file_path", "filePath", "link", "url"] as const;

  for (const field of pathFields) {
    const raw = sanitized[field];
    if (typeof raw !== "string" || !raw.trim()) continue;
    const trimmed = raw.trim();

    if (/^https?:\/\//i.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        // Never expose raw IP-based backend URLs or embedded credentials
        if (/^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname) || parsed.username || parsed.password) {
          const cleanPath = parsed.pathname.replace(/^\/+/, "");
          sanitized[field] = cleanPath ? `/api/media/${cleanPath}` : "";
        }
      } catch {
        sanitized[field] = "";
      }
    } else if (!trimmed.startsWith("/api/media/")) {
      const cleanPath = trimmed.replace(/^\/+/, "");
      if (cleanPath && !cleanPath.includes("..")) {
        sanitized[field] = `/api/media/${cleanPath}`;
      }
    }
  }

  return sanitized;
}

function normalizeAndFilterDocuments(
  payload: unknown,
  pathway: NclexPathway | null,
  learner?: AuthenticatedLearner
): unknown {
  if (!payload) return payload;

  if (Array.isArray(payload)) {
    const filtered = filterRecordsByLearnerPathway(
      payload as Record<string, unknown>[],
      pathway,
      learner
    );
    return filtered.map(sanitizeDocumentRecord);
  }

  if (typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const cloned: Record<string, unknown> = { ...obj };
    if (Array.isArray(obj.items)) {
      cloned.items = filterRecordsByLearnerPathway(
        obj.items as Record<string, unknown>[],
        pathway,
        learner
      ).map(sanitizeDocumentRecord);
    } else if (Array.isArray(obj.documents)) {
      cloned.documents = filterRecordsByLearnerPathway(
        obj.documents as Record<string, unknown>[],
        pathway,
        learner
      ).map(sanitizeDocumentRecord);
    }
    return cloned;
  }

  return payload;
}

async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  options?: {
    pathway?: NclexPathway | null;
    learner?: AuthenticatedLearner;
  }
): Promise<NextResponse> {
  try {
    const contentType = req.headers.get("content-type") || "";
    const isMultipart = contentType.includes("multipart/form-data");

    let body: BodyInit | undefined;
    const headers: Record<string, string> = {
      ...(await getSiteHeaders()),
    };

    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");
    if (castoLine) headers["x-casto-line"] = castoLine;
    if (castoBadge) headers["x-casto-badge"] = castoBadge;

    if (method !== "GET") {
      if (isMultipart) {
        const formData = await req.formData();
        const auth = await verifyCatalogueMutationAuthorization(req, method, { multipart: true });
        if (!auth.authorized) {
          return auth.response!;
        }
        body = formData;
      } else {
        const raw = await req.text();
        let parsedBody: unknown = {};
        if (raw.trim()) {
          try {
            parsedBody = JSON.parse(raw);
            body = JSON.stringify(parsedBody);
            headers["Content-Type"] = "application/json";
          } catch {
            parsedBody = { rawLength: raw.length };
            body = raw;
            headers["Content-Type"] = "text/plain";
          }
        } else {
          body = "{}";
          headers["Content-Type"] = "application/json";
        }
        const auth = await verifyCatalogueMutationAuthorization(req, method, parsedBody);
        if (!auth.authorized) {
          return auth.response!;
        }
      }
    }

    const backendBaseUrl = getBackendBaseUrl();
    const outgoingParams = new URLSearchParams(new URL(req.url).searchParams);
    outgoingParams.delete("pathway");
    const queryParams = method === "GET" ? outgoingParams.toString() : "";
    const url = `${backendBaseUrl}${backendPath}${queryParams ? `?${queryParams}` : ""}`;

    const backendResponse = await fetch(url, {
      method,
      headers,
      body,
      redirect: "manual",
    });

    if (
      backendResponse.status === 301 ||
      backendResponse.status === 302 ||
      backendResponse.status === 303 ||
      backendResponse.status === 307 ||
      backendResponse.status === 308 ||
      backendResponse.type === "opaqueredirect"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Backend session redirect rejected.",
        },
        { status: 401 }
      );
    }

    const responseBody: DynamicStrataResponse = await backendResponse
      .json()
      .catch(() => ({
        error: "Failed to Parse Backend Response",
      }));

    if ("success" in responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error";
    }

    if (method === "GET" && backendResponse.ok && responseBody.data !== undefined) {
      responseBody.data = normalizeAndFilterDocuments(
        responseBody.data,
        options?.pathway ?? null,
        options?.learner
      );
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proxy error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`);
}

export async function PUT(req: NextRequest) {
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`);
}

export async function DELETE(req: NextRequest) {
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const fetchtype = params.get("fetchtype");

  if (fetchtype !== "absolute" && fetchtype !== "distinct" && fetchtype !== "relative") {
    return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
  }

  const pathwayCheck = validateNclexPathwayParam(params.get("pathway"));
  if (!pathwayCheck.valid) {
    return pathwayCheck.response!;
  }

  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated) {
    return sessionCheck.response!;
  }

  if (
    pathwayCheck.pathway &&
    sessionCheck.learner?.pathway &&
    pathwayCheck.pathway !== sessionCheck.learner.pathway
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway document access is not permitted.",
      },
      { status: 403 }
    );
  }

  const effectivePathway = pathwayCheck.pathway ?? sessionCheck.learner?.pathway ?? null;
  return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/${fetchtype}`, {
    pathway: effectivePathway,
    learner: sessionCheck.learner,
  });
}
