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
  matchRecordOwner,
  resolveRecordNclexPathway,
  stripClientIdentityParams,
  type AuthenticatedLearner,
} from "@/lib/auth/learnerAuthorization";
import { normalizeExamPayload } from "@/lib/utils/exams/examContract";
import { stripAnswerKeysFromExamSession } from "@/lib/security/assessmentIntegrity";
import {
  resolveNclexAssessmentGuid,
  resolveNclexPathway,
  NCLEX_CONFIGS,
  isAllowedNclexIdentifier,
  ALLOWED_ASSESSMENT_IDS,
  ALLOWED_ASSESSMENT_GUIDS,
  filterNclexCatalogueRecords,
  reconcileFilteredPagination,
} from "@/lib/config/nclexProgramIdentity";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

// Base Route Logic 📌
const STRATA_GROUP = "assessment";
const STRATA_NAME = "exams";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}`;

// Helper function to Forward Requests to Backend ⚓
async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  searchParamsModifier?: (params: URLSearchParams) => void,
  responseFilter?: (data: unknown) => unknown,
  options?: {
    learner?: AuthenticatedLearner;
    enforceLearnerOwnership?: boolean;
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
    const searchParams = new URL(req.url).searchParams;
    if (searchParamsModifier) {
      searchParamsModifier(searchParams);
    }
    const queryParams = method === "GET" ? searchParams.toString() : "";
    const url = `${backendBaseUrl}${backendPath}${queryParams ? `?${queryParams}` : ""}`;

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

    if (
      backendResponse.ok &&
      options?.enforceLearnerOwnership &&
      options?.learner &&
      responseBody.data &&
      typeof responseBody.data === "object"
    ) {
      const sessionObj = responseBody.data as Record<string, unknown>;
      const examObj =
        sessionObj.exam && typeof sessionObj.exam === "object"
          ? (sessionObj.exam as Record<string, unknown>)
          : null;

      if (examObj) {
        if (matchRecordOwner(examObj, options.learner) === false) {
          return NextResponse.json(
            {
              success: false,
              error: "Forbidden: You are not authorized to access another learner's exam session.",
            },
            { status: 403 }
          );
        }
        const examPathway = resolveRecordNclexPathway(examObj);
        if (
          options.learner.pathway &&
          examPathway &&
          examPathway !== options.learner.pathway
        ) {
          return NextResponse.json(
            {
              success: false,
              error: "Forbidden: Cross-pathway exam session access is not permitted.",
            },
            { status: 403 }
          );
        }
      }

      if (Array.isArray(sessionObj.examActions)) {
        for (const action of sessionObj.examActions) {
          if (
            action &&
            typeof action === "object" &&
            matchRecordOwner(action as Record<string, unknown>, options.learner) === false
          ) {
            return NextResponse.json(
              {
                success: false,
                error: "Forbidden: You are not authorized to access another learner's attempt history.",
              },
              { status: 403 }
            );
          }
        }
      }
    }

    // Apply strict NCLEX programme scope filtering if provided
    if (responseFilter && responseBody.data) {
      responseBody.data = responseFilter(responseBody.data) as typeof responseBody.data;
    }

    // Apply contract normalization for exam title and name parity (DEF-04)
    if (responseBody.data) {
      responseBody.data = normalizeExamPayload(responseBody.data) as typeof responseBody.data;
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    if (err instanceof BackendTransportUnavailableError) {
      return NextResponse.json(
        { error: "Assessment exam service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// POST ROUTE -> Store a New Record
export async function POST(req: NextRequest) {
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/assessment/store`);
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
        { error: "Parent Identifier is Required for distinct exam lookup ⚓" },
        { status: 400 }
      );
    }

    if (!isAllowedNclexIdentifier(rawIdentifier)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }

    const resolvedAssessmentGuid = resolveNclexAssessmentGuid(rawIdentifier);
    if (!resolvedAssessmentGuid) {
      return NextResponse.json(
        { error: "Unable to resolve authoritative assessment identifier for NCLEX scope." },
        { status: 400 }
      );
    }

    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/distinct`,
      (params) => {
        params.set("identifier", resolvedAssessmentGuid);
      },
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as {
          items?: Array<{
            assessmentGuidId?: string;
            assessmentId?: number;
            title?: string;
            name?: string;
            segment?: string;
          }>;
        };
        if (Array.isArray(d.items)) {
          const resolvedPathway = resolveNclexPathway(rawIdentifier, "assessment");
          const expectedAssessmentId = resolvedPathway
            ? NCLEX_CONFIGS[resolvedPathway].assessmentId
            : null;
          d.items = d.items.filter((item) => {
            const label = `${item.title ?? ""} ${item.name ?? ""} ${item.segment ?? ""}`.toUpperCase();
            if (
              resolvedPathway === "NCLEX_RN" &&
              /\bNCLEX[\s_-]*PN\b/.test(label)
            ) {
              return false;
            }
            if (
              resolvedPathway === "NCLEX_PN" &&
              /\bNCLEX[\s_-]*RN\b/.test(label)
            ) {
              return false;
            }
            if (item.assessmentGuidId) {
              return item.assessmentGuidId.toLowerCase() === resolvedAssessmentGuid.toLowerCase();
            }
            if (expectedAssessmentId !== null && item.assessmentId !== undefined) {
              return item.assessmentId === expectedAssessmentId;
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
    const scopedAssessmentGuid = requestedPathway
      ? resolveNclexAssessmentGuid(requestedPathway)
      : null;
    const resolvedPathway = requestedPathway
      ? resolveNclexPathway(requestedPathway, "assessment")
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
            assessmentGuidId?: string;
            assessmentId?: number;
            title?: string;
            name?: string;
            segment?: string;
          }>;
          skewTotal?: number;
          skewTotalPages?: number;
          skewPerPage?: number;
        };
        if (Array.isArray(d.items)) {
          const beforeCount = d.items.length;
          d.items = d.items.filter((item) => {
            const label = `${item.title ?? ""} ${item.name ?? ""} ${item.segment ?? ""}`.toUpperCase();
            if (resolvedPathway === "NCLEX_RN" && /\bNCLEX[\s_-]*PN\b/.test(label)) {
              return false;
            }
            if (resolvedPathway === "NCLEX_PN" && /\bNCLEX[\s_-]*RN\b/.test(label)) {
              return false;
            }
            if (scopedAssessmentGuid) {
              if (item.assessmentGuidId) {
                return item.assessmentGuidId.toLowerCase() === scopedAssessmentGuid.toLowerCase();
              }
              return false;
            }
            if (item.assessmentGuidId) {
              return ALLOWED_ASSESSMENT_GUIDS.has(item.assessmentGuidId.toLowerCase());
            }
            if (item.assessmentId) {
              return ALLOWED_ASSESSMENT_IDS.has(item.assessmentId);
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
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/relative`);
  }

  if (fetchtype === "nominal") {
    const pathwayParam = url.searchParams.get("pathway");
    const strataLevel = (url.searchParams.get("dynamicLearningStrataName") ?? "").trim().toLowerCase();
    const isChildStrataLookup =
      strataLevel === "course" ||
      strataLevel === "subject" ||
      strataLevel === "unit" ||
      strataLevel === "lesson" ||
      strataLevel === "topic" ||
      strataLevel === "concept" ||
      strataLevel === "fact";

    if (pathwayParam && !isAllowedNclexIdentifier(pathwayParam)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }

    if (!pathwayParam && !isChildStrataLookup && rawIdentifier && !isAllowedNclexIdentifier(rawIdentifier)) {
      return NextResponse.json(
        { error: "Unsupported or unauthorized programme identifier. Only NCLEX-RN and NCLEX-PN are supported." },
        { status: 400 }
      );
    }

    if (isChildStrataLookup && (!rawIdentifier || !rawIdentifier.trim())) {
      return NextResponse.json(
        { error: "A valid learning strata identifier is required for nominal exam lookup." },
        { status: 400 }
      );
    }

    const requestedPathway = pathwayParam ?? (!isChildStrataLookup ? rawIdentifier : null);
    let resolvedPathway = requestedPathway
      ? resolveNclexPathway(requestedPathway, "assessment")
      : null;

    if (!resolvedPathway) {
      const sessionCheck = await verifyLearnerSession(req).catch(() => null);
      if (sessionCheck?.authenticated && sessionCheck.learner?.pathway) {
        resolvedPathway = sessionCheck.learner.pathway;
      }
    }

    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/nominal`,
      (params) => {
        params.delete("pathway");
      },
      (data: unknown) => {
        if (!data || typeof data !== "object") return data;
        const d = data as {
          items?: Array<{
            assessmentGuidId?: string;
            assessmentId?: number;
            programGuidId?: string;
            programId?: number;
            title?: string;
            name?: string;
            segment?: string;
          }>;
          skewTotal?: number;
          skewTotalPages?: number;
          skewPerPage?: number;
        };
        if (Array.isArray(d.items)) {
          const beforeCount = d.items.length;
          d.items = filterNclexCatalogueRecords(d.items, {
            pathway: resolvedPathway,
            kind: "exam",
          });
          if (typeof d.skewTotal === "number") {
            const reconciled = reconcileFilteredPagination({
              beforeCount,
              afterCount: d.items.length,
              skewTotal: d.skewTotal,
              skewTotalPages: typeof d.skewTotalPages === "number" ? d.skewTotalPages : 1,
              perPage: typeof d.skewPerPage === "number" ? d.skewPerPage : 12,
            });
            d.skewTotal = reconciled.skewTotal;
            d.skewTotalPages = reconciled.skewTotalPages;
          }
        }
        return d;
      }
    );
  }

  if (fetchtype === "live") {
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }
    const dynamicExamMode = url.searchParams.get("dynamicExamMode");
    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/live`,
      (params) => {
        stripClientIdentityParams(params);
      },
      (data) =>
        stripAnswerKeysFromExamSession(data, {
          mode: dynamicExamMode,
          requireServerTutorClaim: true,
        }),
      {
        learner: sessionCheck.learner,
        enforceLearnerOwnership: true,
      }
    );
  }

  if (fetchtype === "diy") {
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }
    const dynamicExamMode = url.searchParams.get("dynamicExamMode");
    return forwardToBackend(
      req,
      "GET",
      `${BASE_ROUTE}/list/diy/live`,
      (params) => {
        stripClientIdentityParams(params);
      },
      (data) =>
        stripAnswerKeysFromExamSession(data, {
          mode: dynamicExamMode,
          requireServerTutorClaim: true,
        }),
      {
        learner: sessionCheck.learner,
        enforceLearnerOwnership: true,
      }
    );
  }

  return NextResponse.json(
    { error: "Invalid Fetchtype" },
    { status: 400 }
  );
}
