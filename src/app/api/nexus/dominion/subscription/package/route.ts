import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
  isRedirectResponse,
} from "@/lib/config/backendTransport";
import { ALLOWED_PARENT_TABLE_NAMES } from "@/lib/config/nclexProgramIdentity";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";
import {
  verifyLearnerSession,
  validateNclexPathwayParam,
  resolveRecordNclexPathway,
  matchRecordOwner,
  stripClientIdentityParams,
  type NclexPathway,
  type AuthenticatedLearner,
} from "@/lib/auth/learnerAuthorization";

export interface DynamicDominionResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const STRATA_GROUP = "subscription";
const STRATA_NAME = "packages";
const BASE_ROUTE = `/api/castoline/nexus/${STRATA_GROUP}/${STRATA_NAME}`;

/**
 * Checks whether a single systemUsers entry belongs to the verified learner.
 */
function systemUserEntryMatchesLearner(
  entry: unknown,
  learner: AuthenticatedLearner
): boolean {
  if (!entry || typeof entry !== "object") return false;
  const u = entry as Record<string, unknown>;

  if (learner.id != null && u.id != null) {
    if (String(u.id).trim() === String(learner.id).trim()) return true;
  }
  if (learner.guidId && typeof u.guidId === "string" && u.guidId.trim()) {
    if (u.guidId.trim().toLowerCase() === learner.guidId.trim().toLowerCase()) {
      return true;
    }
  }
  if (learner.email && typeof u.email === "string" && u.email.trim()) {
    if (u.email.trim().toLowerCase() === learner.email.trim().toLowerCase()) {
      return true;
    }
  }
  return false;
}

/**
 * Filters a single subscription package record against the verified learner's
 * ownership and optional NCLEX pathway. Returns null if the record must be excluded.
 */
function filterSingleSubscriptionPackage(
  rawRecord: unknown,
  learner: AuthenticatedLearner,
  pathway: NclexPathway | null,
  requireExplicitOwner: boolean
): Record<string, unknown> | null {
  if (!rawRecord || typeof rawRecord !== "object") return null;
  const record = { ...(rawRecord as Record<string, unknown>) };

  let verifiedOwner = false;

  // 1. Check embedded systemUsers array (present on DiscreteSubscriptionPackage DTOs)
  if (Array.isArray(record.systemUsers) && record.systemUsers.length > 0) {
    const matchedUsers = record.systemUsers.filter((u) =>
      systemUserEntryMatchesLearner(u, learner)
    );
    if (matchedUsers.length === 0) {
      return null;
    }
    // Prune systemUsers so only the authenticated learner's own projection is returned
    record.systemUsers = matchedUsers;
    verifiedOwner = true;
  }

  // 2. Check direct owner fields (userId, userGuidId, email)
  const directOwnerMatch = matchRecordOwner(record, learner);
  if (directOwnerMatch === false) {
    return null;
  }
  if (directOwnerMatch === true) {
    verifiedOwner = true;
  }

  // 3. On global list endpoints (fetchtype=absolute), fail closed unless explicit owner matched
  if (requireExplicitOwner && !verifiedOwner) {
    return null;
  }

  // 4. Optional pathway isolation when a specific NCLEX pathway is requested or bound
  if (pathway) {
    const pathwayProbe: Record<string, unknown> = {
      ...record,
      programGuidId:
        record.programGuidId ??
        (record.terminalClusterTableName === "strata_programs"
          ? record.terminalClusterGuidId
          : undefined),
    };
    const recordPathway = resolveRecordNclexPathway(pathwayProbe);
    if (recordPathway && recordPathway !== pathway) {
      return null;
    }
  }

  return record;
}

/**
 * Enforces server-side learner ownership and pathway filtering across all
 * backend subscription package response shapes (array, { items }, { packages }).
 */
function filterSubscriptionPackagePayload(
  payload: unknown,
  learner: AuthenticatedLearner,
  pathway: NclexPathway | null,
  requireExplicitOwner: boolean
): unknown {
  if (!payload || typeof payload !== "object") return payload;

  if (Array.isArray(payload)) {
    return payload
      .map((item) =>
        filterSingleSubscriptionPackage(item, learner, pathway, requireExplicitOwner)
      )
      .filter((item): item is Record<string, unknown> => item !== null);
  }

  const obj = payload as Record<string, unknown>;
  const cloned: Record<string, unknown> = { ...obj };

  if (Array.isArray(obj.items)) {
    const filtered = obj.items
      .map((item) =>
        filterSingleSubscriptionPackage(item, learner, pathway, requireExplicitOwner)
      )
      .filter((item): item is Record<string, unknown> => item !== null);
    cloned.items = filtered;
    if (typeof obj.skewTotal === "number") {
      cloned.skewTotal = filtered.length;
    }
    if (typeof obj.totalItems === "number") {
      cloned.totalItems = filtered.length;
    }
    return cloned;
  }

  if (Array.isArray(obj.packages)) {
    const filtered = obj.packages
      .map((item) =>
        filterSingleSubscriptionPackage(item, learner, pathway, requireExplicitOwner)
      )
      .filter((item): item is Record<string, unknown> => item !== null);
    cloned.packages = filtered;
    if (typeof obj.skewTotal === "number") {
      cloned.skewTotal = filtered.length;
    }
    if (typeof obj.totalItems === "number") {
      cloned.totalItems = filtered.length;
    }
    return cloned;
  }

  return (
    filterSingleSubscriptionPackage(obj, learner, pathway, requireExplicitOwner) ?? {}
  );
}

// Helper function to Forward Requests to Backend
async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  options?: {
    preparsedBody?: unknown;
    learner?: AuthenticatedLearner;
    pathway?: NclexPathway | null;
    requireExplicitOwner?: boolean;
  }
): Promise<NextResponse> {
  try {
    let body: unknown = options?.preparsedBody ?? {};
    if (method !== "GET" && options?.preparsedBody === undefined) {
      body = await req.json().catch(() => ({}));
    }

    const backendBaseUrl = getBackendBaseUrl();
    let queryParams = "";
    if (method === "GET") {
      const outgoingParams = new URLSearchParams(new URL(req.url).searchParams);
      outgoingParams.delete("pathway");
      stripClientIdentityParams(outgoingParams);
      const rawParentTable = outgoingParams.get("parentTableName");
      if (
        rawParentTable !== null &&
        rawParentTable !== "" &&
        !ALLOWED_PARENT_TABLE_NAMES.has(rawParentTable.toLowerCase())
      ) {
        return NextResponse.json(
          {
            error:
              "Invalid parentTableName parameter. Supported value for programme subscription plans is 'program'.",
          },
          { status: 400 }
        );
      }
      if (!rawParentTable) {
        outgoingParams.set("parentTableName", "program");
      }
      queryParams = outgoingParams.toString();
    }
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

    const responseBody: DynamicDominionResponse = await backendResponse
      .json()
      .catch(() => ({
        error: "Failed to Parse Backend Response",
      }));

    if ("success" in responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error";
    }

    if (
      method === "GET" &&
      backendResponse.ok &&
      responseBody.data !== undefined &&
      options?.learner
    ) {
      responseBody.data = filterSubscriptionPackagePayload(
        responseBody.data,
        options.learner,
        options.pathway ?? null,
        Boolean(options.requireExplicitOwner)
      );
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    if (err instanceof BackendTransportUnavailableError) {
      return NextResponse.json(
        { error: "Subscription package service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// POST ROUTE -> Store a New Record (Authenticated Learner Checkout Initiation)
export async function POST(req: NextRequest) {
  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated) {
    return sessionCheck.response!;
  }
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`, {
    learner: sessionCheck.learner,
  });
}

// PUT ROUTE -> Update Existing Record (Privileged Admin Mutation)
export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const auth = await verifyCatalogueMutationAuthorization(req, "PUT", body);
  if (!auth.authorized) {
    return auth.response!;
  }
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`, {
    preparsedBody: body,
  });
}

// DELETE ROUTE -> Remove / Destroy Record (Privileged Admin Mutation)
export async function DELETE(req: NextRequest) {
  const auth = await verifyCatalogueMutationAuthorization(req, "DELETE");
  if (!auth.authorized) {
    return auth.response!;
  }
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

// GET ROUTE -> Learner-owned subscription packages & entitlements (Authenticated Only)
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;
  const fetchtype = params.get("fetchtype");

  const validFetchtype =
    fetchtype === "absolute" ||
    fetchtype === "distinct" ||
    fetchtype === "discrete" ||
    fetchtype === "relative";

  if (!validFetchtype) {
    return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
  }

  // Validate optional pathway parameter against strict NCLEX-RN / NCLEX-PN allowlist
  const pathwayCheck = validateNclexPathwayParam(params.get("pathway"));
  if (!pathwayCheck.valid) {
    return pathwayCheck.response!;
  }

  // Enforce server-side learner session verification before contacting protected backend
  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated || !sessionCheck.learner) {
    return sessionCheck.response!;
  }

  // Enforce pathway binding when the learner account is bound to a specific pathway
  if (
    pathwayCheck.pathway &&
    sessionCheck.learner.pathway &&
    pathwayCheck.pathway !== sessionCheck.learner.pathway
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway subscription package access is not permitted.",
      },
      { status: 403 }
    );
  }

  const effectivePathway = pathwayCheck.pathway ?? sessionCheck.learner.pathway ?? null;

  return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/${fetchtype}`, {
    learner: sessionCheck.learner,
    pathway: effectivePathway,
    requireExplicitOwner: fetchtype === "absolute",
  });
}
