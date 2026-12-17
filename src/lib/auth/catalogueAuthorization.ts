import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";

export interface AuthorizationCheckResult {
  authorized: boolean;
  response?: NextResponse;
  user?: unknown;
}

/**
 * Permitted administrative roles authorized for catalogue mutations.
 * In PrepFord, candidate/learner users have role "learner" / "user".
 * Catalogue modifications (POST/PUT/DELETE) require verified administrator privileges.
 */
export const PERMITTED_CATALOGUE_ADMIN_ROLES = new Set<string>([
  "admin",
  "administrator",
  "superadmin",
  "content_manager",
  "exam_manager",
]);

/**
 * Validates request payload and verifies administrator privileges for catalogue mutations.
 *
 * Rules:
 * 1. Validates mutation payloads: empty or invalid payloads reject with HTTP 400 Bad Request.
 * 2. Unauthenticated requests lacking session credentials reject with HTTP 401 Unauthorized.
 * 3. Authenticated requests from ordinary learners (non-admin) reject with HTTP 403 Forbidden.
 * 4. Fails closed with HTTP 403 Forbidden if backend admin verification cannot be established.
 * 5. Denied requests never reach the backend mutation proxy and never forward tenant credentials.
 */
export async function verifyCatalogueMutationAuthorization(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown
): Promise<AuthorizationCheckResult> {
  // 1. Validate request payload for POST and PUT mutations
  if (method === "POST" || method === "PUT") {
    if (!body || (typeof body === "object" && Object.keys(body as Record<string, unknown>).length === 0)) {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Bad Request: A valid, non-empty JSON request payload is required for catalogue mutations ⚓",
          },
          { status: 400 }
        ),
      };
    }
  }

  // 2. Extract session headers
  const castoLine = req.headers.get("x-casto-line");
  const castoBadge = req.headers.get("x-casto-badge");

  if (!castoLine || !castoBadge) {
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Active administrator session credentials are required for catalogue mutations ⚓",
        },
        { status: 401 }
      ),
    };
  }

  // 3. Verify session & administrator role with backend
  try {
    const backendBaseUrl = getBackendBaseUrl();
    const siteHeaders = await getSiteHeaders();

    const verifyResponse = await fetch(`${backendBaseUrl}/api/castoline/system/user/list/current`, {
      method: "GET",
      headers: {
        ...siteHeaders,
        "x-casto-line": castoLine,
        "x-casto-badge": castoBadge,
      },
      redirect: "manual",
    });

    // Check for redirect or unauthorized responses indicating absent or expired session
    if (
      verifyResponse.status === 301 ||
      verifyResponse.status === 302 ||
      verifyResponse.status === 401 ||
      verifyResponse.type === "opaqueredirect"
    ) {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Unauthorized: The provided session credentials are invalid or have expired ⚓",
          },
          { status: 401 }
        ),
      };
    }

    if (!verifyResponse.ok) {
      // Backend returned error - fail closed
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: Unable to verify administrator authorization with backend ⚓",
          },
          { status: 403 }
        ),
      };
    }

    const rawParsed = await verifyResponse.json().catch(() => null);
    const userData =
      rawParsed && typeof rawParsed === "object"
        ? ((rawParsed as Record<string, unknown>).user ??
            (rawParsed as Record<string, unknown>).data ??
            rawParsed)
        : null;
    if (!userData || typeof userData !== "object") {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: Malformed backend user verification response ⚓",
          },
          { status: 403 }
        ),
      };
    }

    // Inspect user roles and administrative classification
    const rawRoles = (userData as { roles?: unknown }).roles;
    const roleNames: string[] = [];
    if (Array.isArray(rawRoles)) {
      for (const r of rawRoles) {
        if (typeof r === "string") {
          roleNames.push(r.toLowerCase());
        } else if (r && typeof r === "object" && "name" in r && typeof (r as { name: unknown }).name === "string") {
          roleNames.push(((r as { name: string }).name).toLowerCase());
        }
      }
    }

    const userType = String(
      (userData as { userType?: string }).userType ||
      (userData as { role?: string }).role ||
      ""
    ).toLowerCase();

    const isAdmin =
      roleNames.some((role) => PERMITTED_CATALOGUE_ADMIN_ROLES.has(role)) ||
      PERMITTED_CATALOGUE_ADMIN_ROLES.has(userType);

    if (!isAdmin) {
      return {
        authorized: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: Ordinary learner accounts are not authorized to perform catalogue mutations ⚓",
          },
          { status: 403 }
        ),
      };
    }

    return { authorized: true, user: userData };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Network error";
    console.error("Catalogue authorization check failed:", errorMsg);
    // Fail closed: Never grant access on network or verification error
    return {
      authorized: false,
      response: NextResponse.json(
        {
          success: false,
          error: "Forbidden: Administrator verification service unreachable. Failing closed ⚓",
        },
        { status: 403 }
      ),
    };
  }
}
