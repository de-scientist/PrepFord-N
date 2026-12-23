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
  verifyLearnerSession,
  validateNclexPathwayParam,
  filterRecordsByLearnerPathway,
  matchRecordOwner,
  stripClientIdentityParams,
  type NclexPathway,
  type AuthenticatedLearner,
} from "@/lib/auth/learnerAuthorization";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const STRATA_GROUP = "assessment";
const STRATA_NAME = "exams";
const TARGET_NAME = "results";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}/${TARGET_NAME}`;

/**
 * Applies strict server-side learner ownership and NCLEX pathway filtering
 * to backend assessment result payloads while reconciling totalResults.
 */
function filterResultPayload(
  payload: unknown,
  pathway: NclexPathway | null,
  learner?: AuthenticatedLearner
): unknown {
  if (!payload || typeof payload !== "object") return payload;

  if (Array.isArray(payload)) {
    return filterRecordsByLearnerPathway(
      payload as Record<string, unknown>[],
      pathway,
      learner
    );
  }

  const obj = payload as Record<string, unknown>;
  const cloned: Record<string, unknown> = { ...obj };

  if (Array.isArray(obj.users)) {
    // Handles StrataUserExamResultResponse ({ users: StrataUserResultGroup[], totalUsers, ... })
    // returned by fetchtype=absolute. Fails closed: only the verified learner's own group is kept.
    const filteredUsers: Record<string, unknown>[] = [];
    for (const rawGroup of obj.users) {
      if (!rawGroup || typeof rawGroup !== "object") continue;
      const group = rawGroup as Record<string, unknown>;
      const ownerMatch = matchRecordOwner(group, learner);
      if (ownerMatch !== true) continue;

      const groupResults = Array.isArray(group.results)
        ? filterRecordsByLearnerPathway(
            group.results as Record<string, unknown>[],
            pathway,
            learner
          )
        : [];
      filteredUsers.push({
        ...group,
        results: groupResults,
      });
    }
    cloned.users = filteredUsers;
    if (typeof obj.totalUsers === "number") {
      cloned.totalUsers = filteredUsers.length;
    }
    const perPage = typeof obj.perPage === "number" && obj.perPage > 0 ? obj.perPage : 20;
    const totalOwnedResults = filteredUsers.reduce((acc, g) => acc + (Array.isArray(g.results) ? g.results.length : 0), 0);
    if (typeof obj.totalPages === "number") {
      cloned.totalPages = totalOwnedResults === 0 ? 1 : Math.max(1, Math.ceil(filteredUsers.length / perPage));
    }
  } else if (Array.isArray(obj.results)) {
    const filtered = filterRecordsByLearnerPathway(
      obj.results as Record<string, unknown>[],
      pathway,
      learner
    );
    cloned.results = filtered;
    cloned.totalResults = filtered.length;
    if (typeof obj.totalPages === "number") {
      const perPage = typeof obj.perPage === "number" && obj.perPage > 0 ? obj.perPage : 20;
      cloned.totalPages = filtered.length === 0 ? 1 : Math.max(1, Math.ceil(filtered.length / perPage));
    }
  } else if (Array.isArray(obj.items)) {
    const filtered = filterRecordsByLearnerPathway(
      obj.items as Record<string, unknown>[],
      pathway,
      learner
    );
    cloned.items = filtered;
    if (typeof obj.totalResults === "number") {
      cloned.totalResults = filtered.length;
    }
    if (typeof obj.totalItems === "number") {
      cloned.totalItems = filtered.length;
    }
    if (typeof obj.totalPages === "number") {
      const perPage = typeof obj.perPage === "number" && obj.perPage > 0 ? obj.perPage : 20;
      cloned.totalPages = filtered.length === 0 ? 1 : Math.max(1, Math.ceil(filtered.length / perPage));
    }
  }

  return cloned;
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
    let body: unknown = {};
    if (method !== "GET") {
      body = await req.json().catch(() => ({}));
      const auth = await verifyCatalogueMutationAuthorization(req, method, body);
      if (!auth.authorized) {
        return auth.response!;
      }
    }

    const backendBaseUrl = getBackendBaseUrl();
    const outgoingParams = new URLSearchParams(new URL(req.url).searchParams);
    // Do not forward BFF-only pathway filter param or client-supplied learner identity overrides
    outgoingParams.delete("pathway");
    stripClientIdentityParams(outgoingParams);
    const queryParams = method === "GET" ? outgoingParams.toString() : "";
    const url = `${backendBaseUrl}${backendPath}${queryParams ? `?${queryParams}` : ""}`;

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

    const responseBody: DynamicStrataResponse = await backendResponse
      .json()
      .catch(() => ({
        error: "Failed to Parse Backend Response",
      }));

    if ("success" in responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error";
    }

    if (method === "GET" && backendResponse.ok && responseBody.data !== undefined) {
      responseBody.data = filterResultPayload(
        responseBody.data,
        options?.pathway ?? null,
        options?.learner
      );
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    if (err instanceof BackendTransportUnavailableError) {
      return NextResponse.json(
        { error: "Assessment result service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// DELETE ROUTE -> Remove / Destroy Record (Admin Only)
export async function DELETE(req: NextRequest) {
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

// GET ROUTE -> list [ Supports Filters / Pagination / Pathway Isolation ]
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const fetchtype = params.get("fetchtype");
  const isDiy = params.get("isDiy") === "true";

  // 1. Validate fetchtype first
  const validFetchtype =
    fetchtype === "absolute" ||
    fetchtype === "relative" ||
    fetchtype === "current" ||
    fetchtype === "distinct" ||
    (fetchtype === "nominal" && !isDiy);

  if (!validFetchtype) {
    return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
  }

  // 2. Validate requested pathway parameter (rejects unsupported tracks such as ATI_TEAS, HESI_A2, GED)
  const pathwayCheck = validateNclexPathwayParam(params.get("pathway"));
  if (!pathwayCheck.valid) {
    return pathwayCheck.response!;
  }

  // 3. Enforce server-side learner session verification
  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated) {
    return sessionCheck.response!;
  }

  // 4. If the learner account is bound to a specific pathway on the backend, enforce it
  const effectivePathway = pathwayCheck.pathway ?? sessionCheck.learner?.pathway ?? null;
  if (
    pathwayCheck.pathway &&
    sessionCheck.learner?.pathway &&
    pathwayCheck.pathway !== sessionCheck.learner.pathway
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway analytics access is not permitted.",
      },
      { status: 403 }
    );
  }

  const prefix = isDiy ? "list/diy" : "list";
  const targetPath =
    fetchtype === "nominal"
      ? `${BASE_ROUTE}/list/nominal`
      : `${BASE_ROUTE}/${prefix}/${fetchtype}`;

  return forwardToBackend(req, "GET", targetPath, {
    pathway: effectivePathway,
    learner: sessionCheck.learner,
  });
}
