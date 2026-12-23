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
  ALLOWED_ASSESSMENT_IDS,
  ALLOWED_ASSESSMENT_GUIDS,
  isAllowedNclexIdentifier,
  resolveNclexPathway,
  NCLEX_CONFIGS,
} from "@/lib/config/nclexProgramIdentity";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T; // Optional Payload for List Endpoints 📌
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

// Base Route Logic 📌
const STRATA_GROUP = "assessment";
const STRATA_NAME = "assessments";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}`;

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Helper function to Forward Requests to  Backend ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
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

    //  EXTRACT SESSION HEADERS FIRST
    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");

    const headers: Record<string, string> = {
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

    // Normalize Backend Failures and Errors !
    if ('success' in responseBody && responseBody.success === false) {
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
        { error: "Assessment catalogue service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// POST ROUTE -> Store a New Record
export async function POST(req: NextRequest) {
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`);
}

// ────────────────────────────────────────────────────────────────────────────────────
// PUT ROUTE -> Update Existing Record !
export async function PUT(req: NextRequest) {
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`);
}

// ────────────────────────────────────────────────────────────────────────────────────
// DELETE ROUTE -> Remove / Destroy Record !
export async function DELETE(req: NextRequest) {
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

// ────────────────────────────────────────────────────────────────────────────────────
// GET ROUTE -> list [ Supports Filters / Pagination ]
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const fetchtype = url.searchParams.get("fetchtype");
  const rawIdentifier = url.searchParams.get("identifier");

  // STRICT NCLEX SCOPE FILTERING FOR ABSOLUTE FETCH (DEF-03)
  if (fetchtype === "absolute") {
    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/absolute`,
      undefined,
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as { items?: Array<{ guidId?: string; id?: number }> };
        if (Array.isArray(d.items)) {
          d.items = d.items.filter((item) => {
            if (item.guidId) {
              return ALLOWED_ASSESSMENT_GUIDS.has(item.guidId.toLowerCase());
            }
            if (item.id) {
              return ALLOWED_ASSESSMENT_IDS.has(item.id);
            }
            return false;
          });
        }
        return d;
      }
    );
  }

  // STRICT NCLEX SCOPE VALIDATION FOR DISTINCT FETCH
  if (fetchtype === "distinct") {
    if (rawIdentifier) {
      if (!isAllowedNclexIdentifier(rawIdentifier)) {
        return NextResponse.json(
          { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
          { status: 400 }
        );
      }

      const pathway = resolveNclexPathway(rawIdentifier);
      const targetGuid = pathway ? NCLEX_CONFIGS[pathway].assessmentGuidId : rawIdentifier;

      return forwardToBackend(
        req,
        "GET",
        `${BASE_ROUTE}/list/distinct`,
        (params) => {
          params.set("identifier", targetGuid);
        },
        (data: unknown) => {
          if (!data || typeof data !== "object") return data;
          const d = data as { items?: Array<{ guidId?: string; id?: number }> };
          if (Array.isArray(d.items)) {
            d.items = d.items.filter((item) => {
              if (item.guidId) {
                return ALLOWED_ASSESSMENT_GUIDS.has(item.guidId.toLowerCase());
              }
              if (item.id) {
                return ALLOWED_ASSESSMENT_IDS.has(item.id);
              }
              return false;
            });
          }
          return d;
        }
      );
    }

    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/distinct`,
      undefined,
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as { items?: Array<{ guidId?: string; id?: number }> };
        if (Array.isArray(d.items)) {
          d.items = d.items.filter((item) => {
            if (item.guidId) {
              return ALLOWED_ASSESSMENT_GUIDS.has(item.guidId.toLowerCase());
            }
            if (item.id) {
              return ALLOWED_ASSESSMENT_IDS.has(item.id);
            }
            return false;
          });
        }
        return d;
      }
    );
  }

  if (fetchtype === "relative") {
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/relative`);
  }

  return NextResponse.json(
    { error: "Invalid Fetchtype" },
    { status: 400 }
  );
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
