import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  NCLEX_CONFIGS,
  resolveNclexPathway,
} from "@/lib/config/nclexProgramIdentity";

export type NclexPathway = "NCLEX_RN" | "NCLEX_PN";

export interface AuthenticatedLearner {
  id?: number | string;
  guidId?: string;
  email?: string;
  userName?: string;
  role?: string;
  roles?: string[];
  pathway?: NclexPathway | null;
}

export interface LearnerSessionResult {
  authenticated: boolean;
  learner?: AuthenticatedLearner;
  rawPayload?: unknown;
  response?: NextResponse;
}

/**
 * Verifies an active learner session against the hosted Castoline .NET backend.
 *
 * Security invariants:
 * - Never trusts client-supplied userId, role, or pathway without backend session verification.
 * - Uses redirect: "manual" so session tokens are never forwarded across untrusted redirects.
 * - Fails closed on 3xx, 401, 403, malformed responses, or network errors.
 * - Never logs raw session tokens, passwords, or full response payloads.
 */
export async function verifyLearnerSession(
  req: NextRequest
): Promise<LearnerSessionResult> {
  const castoLine = req.headers.get("x-casto-line")?.trim();
  const castoBadge = req.headers.get("x-casto-badge")?.trim();

  if (!castoLine || !castoBadge) {
    return {
      authenticated: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Active learner session credentials are required.",
        },
        { status: 401 }
      ),
    };
  }

  try {
    const backendBaseUrl = getBackendBaseUrl();
    const siteHeaders = await getSiteHeaders();
    const verifyUrl = `${backendBaseUrl}/api/castoline/system/user/list/current`;

    const fetchVerify = async (): Promise<Response> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);
      try {
        return await fetch(verifyUrl, {
          method: "GET",
          headers: {
            ...siteHeaders,
            "x-casto-line": castoLine,
            "x-casto-badge": castoBadge,
          },
          redirect: "manual",
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }
    };

    let verifyResponse: Response;
    try {
      verifyResponse = await fetchVerify();
      if (verifyResponse.status >= 502 && verifyResponse.status <= 504) {
        await new Promise((r) => setTimeout(r, 250));
        verifyResponse = await fetchVerify();
      }
    } catch {
      await new Promise((r) => setTimeout(r, 250));
      verifyResponse = await fetchVerify();
    }

    if (
      verifyResponse.status === 301 ||
      verifyResponse.status === 302 ||
      verifyResponse.status === 303 ||
      verifyResponse.status === 307 ||
      verifyResponse.status === 308 ||
      verifyResponse.status === 401 ||
      verifyResponse.type === "opaqueredirect"
    ) {
      return {
        authenticated: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Unauthorized: Session credentials are invalid or have expired.",
          },
          { status: 401 }
        ),
      };
    }

    if (!verifyResponse.ok) {
      return {
        authenticated: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: Unable to verify learner session with backend.",
          },
          { status: 403 }
        ),
      };
    }

    const rawText = await verifyResponse.text();
    if (!rawText.trim() || rawText.trim().startsWith("<")) {
      return {
        authenticated: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Unauthorized: Session verification returned an invalid response.",
          },
          { status: 401 }
        ),
      };
    }

    let parsedPayload: unknown = null;
    let userData: Record<string, unknown> | null = null;
    try {
      const parsed = JSON.parse(rawText);
      parsedPayload = parsed;
      if (parsed && typeof parsed === "object") {
        // Handle both direct user object and { data: user } or { user: user } envelopes
        const candidate =
          (parsed as Record<string, unknown>).user ??
          (parsed as Record<string, unknown>).data ??
          parsed;
        if (candidate && typeof candidate === "object") {
          userData = candidate as Record<string, unknown>;
        }
      }
    } catch {
      userData = null;
    }

    if (!userData) {
      return {
        authenticated: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: Malformed learner session verification response.",
          },
          { status: 403 }
        ),
      };
    }

    const rawRoles = userData.roles;
    const roles: string[] = [];
    if (Array.isArray(rawRoles)) {
      for (const r of rawRoles) {
        if (typeof r === "string") roles.push(r.toLowerCase());
        else if (r && typeof r === "object" && "name" in r && typeof (r as { name: unknown }).name === "string") {
          roles.push(((r as { name: string }).name).toLowerCase());
        }
      }
    }

    const declaredPathway = resolveNclexPathway(
      (userData.pathway ?? userData.segment ?? userData.programSegment) as string | undefined
    );

    const learner: AuthenticatedLearner = {
      id: (userData.id ?? userData.userId) as number | string | undefined,
      guidId: (userData.guidId ?? userData.userGuidId) as string | undefined,
      email: typeof userData.email === "string" ? userData.email : undefined,
      userName: typeof userData.userName === "string" ? userData.userName : undefined,
      role: typeof userData.role === "string"
        ? userData.role.toLowerCase()
        : typeof userData.userType === "string"
          ? userData.userType.toLowerCase()
          : undefined,
      roles,
      pathway: declaredPathway,
    };

    return { authenticated: true, learner, rawPayload: parsedPayload };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Network error";
    console.error("[learnerAuthorization] Session verification error:", errorMsg);
    return {
      authenticated: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Forbidden: Session verification service unavailable. Failing closed.",
        },
        { status: 403 }
      ),
    };
  }
}

/**
 * Strictly resolves a pathway parameter to "NCLEX_RN" or "NCLEX_PN".
 * Returns a 400 Bad Request response if the value is invalid or out of scope (e.g. ATI_TEAS, HESI_A2, GED).
 */
export function validateNclexPathwayParam(
  rawValue: string | null | undefined,
  options?: { required?: boolean }
): { valid: boolean; pathway: NclexPathway | null; response?: NextResponse } {
  if (!rawValue || !rawValue.trim()) {
    if (options?.required) {
      return {
        valid: false,
        pathway: null,
        response: NextResponse.json(
          {
            success: false,
            error: "Bad Request: A valid NCLEX pathway ('NCLEX_RN' or 'NCLEX_PN') is required.",
          },
          { status: 400 }
        ),
      };
    }
    return { valid: true, pathway: null };
  }

  const resolved = resolveNclexPathway(rawValue);
  if (!resolved) {
    return {
      valid: false,
      pathway: null,
      response: NextResponse.json(
        {
          success: false,
          error: "Forbidden: Unsupported pathway identifier. PrepFord supports NCLEX-RN and NCLEX-PN only.",
        },
        { status: 403 }
      ),
    };
  }

  return { valid: true, pathway: resolved };
}

/**
 * Infers the canonical NCLEX pathway of a backend record (exam result, exam, document, etc.)
 * using authoritative program/assessment/course IDs, GUIDs, segments, and names.
 * Returns null if the record cannot be matched to NCLEX-RN or NCLEX-PN.
 */
export function resolveRecordNclexPathway(
  record: Record<string, unknown>
): NclexPathway | null {
  if (!record || typeof record !== "object") return null;

  // 1. Direct segment or pathway fields
  const directCandidates = [
    record.segment,
    record.pathway,
    record.programSegment,
    record.parentName,
  ];
  for (const val of directCandidates) {
    if (typeof val === "string" && val.trim()) {
      const resolved = resolveNclexPathway(val);
      if (resolved) return resolved;
      // Explicitly detect non-NCLEX segments so they never accidentally match
      const upper = val.trim().toUpperCase().replace(/-/g, "_");
      if (
        upper === "ATI_TEAS" ||
        upper === "HESI_A2" ||
        upper === "GED" ||
        upper === "CNA" ||
        upper === "PRE_NURSING" ||
        upper === "RN_NURSING" ||
        upper === "LPN_NURSING" ||
        upper === "CERTIFICATION"
      ) {
        return null;
      }
    }
  }

  // 2. Authoritative GUID matches (program, assessment, course)
  const guidCandidates = [
    record.programGuidId,
    record.program_guid_id,
    record.assessmentGuidId,
    record.assessment_guid_id,
    record.courseGuidId,
    record.course_guid_id,
  ];
  for (const val of guidCandidates) {
    if (typeof val === "string" && val.trim()) {
      const resolved = resolveNclexPathway(val);
      if (resolved) return resolved;
    }
  }

  // 3. Authoritative numeric ID matches with explicit context
  if (record.programId != null) {
    const resolved = resolveNclexPathway(record.programId as number | string, "program");
    if (resolved) return resolved;
  }
  if (record.assessmentId != null) {
    const resolved = resolveNclexPathway(record.assessmentId as number | string, "assessment");
    if (resolved) return resolved;
  }
  if (record.courseId != null) {
    const resolved = resolveNclexPathway(record.courseId as number | string, "course");
    if (resolved) return resolved;
  }

  // 4. Name/title heuristics strictly limited to explicit NCLEX-RN / NCLEX-PN markers
  const textCandidates = [
    record.programName,
    record.assessmentName,
    record.title,
    record.name,
    record.file_tag,
    record.target,
  ];
  for (const val of textCandidates) {
    if (typeof val === "string" && val.trim()) {
      const lower = val.toLowerCase();
      const hasRn = /\bnclex[\s_-]*rn\b/.test(lower);
      const hasPn = /\bnclex[\s_-]*pn\b/.test(lower);
      if (hasRn && !hasPn) return "NCLEX_RN";
      if (hasPn && !hasRn) return "NCLEX_PN";
    }
  }

  return null;
}

const CLIENT_IDENTITY_OVERRIDE_PARAMS = [
  "userId",
  "user_id",
  "userGuidId",
  "user_guid_id",
  "learnerId",
  "learner_id",
  "email",
  "userName",
  "username",
];

/**
 * Removes client-supplied learner identity override query parameters so downstream
 * backend requests cannot be steered toward another learner's records.
 */
export function stripClientIdentityParams(params: URLSearchParams): void {
  const keysToDelete: string[] = [];
  for (const key of params.keys()) {
    const lower = key.toLowerCase();
    if (
      CLIENT_IDENTITY_OVERRIDE_PARAMS.some((p) => p.toLowerCase() === lower)
    ) {
      keysToDelete.push(key);
    }
  }
  for (const key of keysToDelete) {
    params.delete(key);
  }
}

/**
 * Evaluates whether an identity-bearing record matches the verified learner.
 * Returns:
 * - true if at least one owner field matches the verified learner
 * - false if any present owner field contradicts the verified learner
 * - null if no owner fields are present on the record (caller decides fail-closed policy)
 */
export function matchRecordOwner(
  record: Record<string, unknown>,
  learner?: AuthenticatedLearner
): boolean | null {
  if (!learner) return false;

  let sawOwnerField = false;

  const recId = record.userId ?? record.user_id ?? record.learnerId;
  if (recId != null && String(recId).trim() !== "") {
    sawOwnerField = true;
    if (learner.id == null || String(recId).trim() !== String(learner.id).trim()) {
      return false;
    }
  }

  const recGuid = record.userGuidId ?? record.user_guid_id;
  if (typeof recGuid === "string" && recGuid.trim() !== "") {
    sawOwnerField = true;
    if (
      !learner.guidId ||
      recGuid.trim().toLowerCase() !== learner.guidId.trim().toLowerCase()
    ) {
      return false;
    }
  }

  const recEmail = record.email;
  if (typeof recEmail === "string" && recEmail.trim() !== "") {
    sawOwnerField = true;
    if (
      !learner.email ||
      recEmail.trim().toLowerCase() !== learner.email.trim().toLowerCase()
    ) {
      return false;
    }
  }

  return sawOwnerField ? true : null;
}

/**
 * Checks whether a backend record belongs strictly to the target NCLEX pathway
 * and (when learner identity and record owner fields are present) belongs to the authenticated learner.
 */
export function recordBelongsToLearnerPathway(
  record: Record<string, unknown>,
  targetPathway: NclexPathway | null,
  learner?: AuthenticatedLearner
): boolean {
  // Ownership check when learner.id / learner.guidId and record owner fields are present
  if (learner?.id != null && record.userId != null) {
    if (String(record.userId) !== String(learner.id)) {
      return false;
    }
  }
  if (
    learner?.guidId &&
    typeof record.userGuidId === "string" &&
    record.userGuidId.trim() !== ""
  ) {
    if (record.userGuidId.trim().toLowerCase() !== learner.guidId.trim().toLowerCase()) {
      return false;
    }
  }

  const recordPathway = resolveRecordNclexPathway(record);

  // If a specific target pathway was requested, require exact match
  if (targetPathway) {
    return recordPathway === targetPathway;
  }

  // Otherwise, at minimum require that the record is within NCLEX-RN or NCLEX-PN scope
  return recordPathway === "NCLEX_RN" || recordPathway === "NCLEX_PN";
}

/**
 * Filters a list of backend records to strictly enforce learner ownership and NCLEX pathway isolation.
 */
export function filterRecordsByLearnerPathway<T extends Record<string, unknown>>(
  records: T[],
  targetPathway: NclexPathway | null,
  learner?: AuthenticatedLearner
): T[] {
  return records.filter((rec) =>
    recordBelongsToLearnerPathway(rec, targetPathway, learner)
  );
}

/**
 * Returns the canonical NCLEX configuration for a validated pathway.
 */
export function getNclexPathwayConfig(pathway: NclexPathway) {
  return NCLEX_CONFIGS[pathway];
}
