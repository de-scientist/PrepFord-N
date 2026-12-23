import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
  isRedirectResponse,
} from "@/lib/config/backendTransport";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";
import {
  resolveNclexCourseGuid,
  resolveNclexPathway,
  NCLEX_CONFIGS,
  isAllowedNclexIdentifier,
  ALLOWED_COURSE_IDS,
  ALLOWED_COURSE_GUIDS,
} from "@/lib/config/nclexProgramIdentity";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

// Base Route Logic 📌
const STRATA_GROUP = "learning";
const STRATA_NAME = "subjects";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}`;

// Helper function to Forward Requests to Backend ⚓
async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  searchParamsModifier?: (params: URLSearchParams) => void,
  responseFilter?: (data: unknown) => unknown
): Promise<NextResponse> {
  try {
    let body: unknown = {};
    if (method !== "GET") {
      body = await req.json().catch(() => ({}));
      const auth = await verifyCatalogueMutationAuthorization(req, method, body);
      if (!auth.authorized) {
        return auth.response!;
      }
    }

    const backendBaseUrl = getBackendBaseUrl();
    const searchParams = new URL(req.url).searchParams;
    if (searchParamsModifier) {
      searchParamsModifier(searchParams);
    }
    const queryParams = method === "GET" ? searchParams.toString() : "";
    const url = `${backendBaseUrl}${backendPath}${queryParams ? `?${queryParams}` : ""}`;

    console.log(`🌿 [${STRATA_NAME} Route] Forwarding ${method} To :`, url);

    // EXTRACT SESSION HEADERS FIRST
    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(await getSiteHeaders()),
    };

    if (castoLine) headers["x-casto-line"] = castoLine;
    if (castoBadge) headers["x-casto-badge"] = castoBadge;

    const backendResponse =
      method === "GET"
        ? await fetchWithBackendRetry(url, {
            method,
            headers,
            redirect: "manual",
          })
        : await fetch(url, {
            method,
            headers,
            body: JSON.stringify(body),
            redirect: "manual",
          });

    if (isRedirectResponse(backendResponse)) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Backend session redirect rejected.",
        },
        { status: 401 }
      );
    }

    const responseBody: DynamicStrataResponse = await backendResponse.json().catch(() => ({
      error: "Failed to Parse Backend Response ⚓",
    }));

    // Normalize Backend Failures and Errors
    if ("success" in responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error 🔖";
    }

    // Apply strict NCLEX programme scope filtering if provided
    if (responseFilter && responseBody.data) {
      responseBody.data = responseFilter(responseBody.data) as typeof responseBody.data;
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    if (err instanceof BackendTransportUnavailableError) {
      return NextResponse.json(
        { error: "Learning subject service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// POST ROUTE -> Store a New Record
export async function POST(req: NextRequest) {
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`);
}

// PUT ROUTE -> Update Existing Record
export async function PUT(req: NextRequest) {
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`);
}

// DELETE ROUTE -> Remove / Destroy Record
export async function DELETE(req: NextRequest) {
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

// GET ROUTE -> list [ Supports Filters / Pagination ]
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const fetchtype = url.searchParams.get("fetchtype");
  const rawIdentifier = url.searchParams.get("identifier");

  // STRICT NCLEX SCOPE VALIDATION FOR DISTINCT FETCH
  if (fetchtype === "distinct") {
    if (!rawIdentifier) {
      return NextResponse.json(
        { error: "Parent Identifier is Required for distinct subject lookup ⚓" },
        { status: 400 }
      );
    }

    if (!isAllowedNclexIdentifier(rawIdentifier)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }

    const resolvedCourseGuid = resolveNclexCourseGuid(rawIdentifier);
    if (!resolvedCourseGuid) {
      return NextResponse.json(
        { error: "Unable to resolve authoritative course identifier for NCLEX scope." },
        { status: 400 }
      );
    }

    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/distinct`,
      (params) => {
        params.set("identifier", resolvedCourseGuid);
      },
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as { items?: Array<{ courseGuidId?: string; courseId?: number }> };
        if (Array.isArray(d.items)) {
          const resolvedPathway = resolveNclexPathway(rawIdentifier, "course");
          const expectedCourseId = resolvedPathway
            ? NCLEX_CONFIGS[resolvedPathway].primaryCourseId
            : null;
          d.items = d.items.filter((item) => {
            if (item.courseGuidId) {
              return item.courseGuidId.toLowerCase() === resolvedCourseGuid.toLowerCase();
            }
            if (expectedCourseId !== null && item.courseId !== undefined) {
              return item.courseId === expectedCourseId;
            }
            return false;
          });
        }
        return d;
      }
    );
  }

  // STRICT NCLEX SCOPE FILTERING FOR ABSOLUTE FETCH
  if (fetchtype === "absolute") {
    const requestedPathway = url.searchParams.get("pathway");
    if (requestedPathway && !isAllowedNclexIdentifier(requestedPathway)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }
    const resolvedPathway = requestedPathway
      ? resolveNclexPathway(requestedPathway, "course")
      : null;
    const scopedCourseGuid = requestedPathway
      ? resolveNclexCourseGuid(requestedPathway)
      : null;

    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/absolute`,
      (params) => {
        params.delete("pathway");
      },
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as {
          items?: Array<{
            courseGuidId?: string;
            courseId?: number;
            name?: string;
            title?: string;
            segment?: string;
          }>;
          skewTotal?: number;
          skewTotalPages?: number;
          skewPerPage?: number;
        };
        if (Array.isArray(d.items)) {
          const beforeCount = d.items.length;
          d.items = d.items.filter((item) => {
            const label = `${item.name ?? ""} ${item.title ?? ""} ${item.segment ?? ""}`.toUpperCase();
            if (resolvedPathway === "NCLEX_RN" && /\bNCLEX[\s_-]*PN\b/.test(label)) {
              return false;
            }
            if (resolvedPathway === "NCLEX_PN" && /\bNCLEX[\s_-]*RN\b/.test(label)) {
              return false;
            }
            if (scopedCourseGuid) {
              if (item.courseGuidId) {
                return item.courseGuidId.toLowerCase() === scopedCourseGuid.toLowerCase();
              }
              return false;
            }
            if (item.courseGuidId) {
              return ALLOWED_COURSE_GUIDS.has(item.courseGuidId.toLowerCase());
            }
            if (item.courseId) {
              return ALLOWED_COURSE_IDS.has(item.courseId);
            }
            return false;
          });
          if (d.items.length !== beforeCount && typeof d.skewTotal === "number") {
            const removed = beforeCount - d.items.length;
            d.skewTotal = Math.max(d.items.length, d.skewTotal - removed);
            const perPage = typeof d.skewPerPage === "number" && d.skewPerPage > 0 ? d.skewPerPage : 12;
            d.skewTotalPages = d.skewTotal === 0 ? 1 : Math.max(1, Math.ceil(d.skewTotal / perPage));
          }
        }
        return d;
      }
    );
  }

  if (fetchtype === "relative") {
    const parentName = url.searchParams.get("parentName");
    if (parentName && !isAllowedNclexIdentifier(parentName)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/relative`);
  }

  return NextResponse.json(
    { error: "Invalid Fetchtype" },
    { status: 400 }
  );
}
