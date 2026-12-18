import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";
import {
  verifyLearnerSession,
  stripClientIdentityParams,
} from "@/lib/auth/learnerAuthorization";

export interface DynamicSystemUserResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const TARGET_NAME = "user";
const BASE_ROUTE = `/api/castoline/system/${TARGET_NAME}`;

async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  options?: {
    preparsedBody?: unknown;
    stripIdentityQuery?: boolean;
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
      if (options?.stripIdentityQuery) {
        stripClientIdentityParams(outgoingParams);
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

    const backendResponse = await fetch(url, {
      method,
      headers,
      body: method !== "GET" ? JSON.stringify(body) : undefined,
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

    const responseBody: DynamicSystemUserResponse = await backendResponse
      .json()
      .catch(() => ({
        error: "Failed to Parse Backend Response",
      }));

    return NextResponse.json(responseBody, {
      status: backendResponse.status,
    });
  } catch (err: unknown) {
    const errorMsg =
      err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// POST ROUTE -> Store a New Record (Admin Only)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const auth = await verifyCatalogueMutationAuthorization(req, "POST", body);
  if (!auth.authorized) {
    return auth.response!;
  }
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`, {
    preparsedBody: body,
  });
}

// PUT ROUTE -> Update Existing Record (Admin Only)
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

// DELETE ROUTE -> Remove / Destroy Record (Admin Only)
export async function DELETE(req: NextRequest) {
  const auth = await verifyCatalogueMutationAuthorization(req, "DELETE");
  if (!auth.authorized) {
    return auth.response!;
  }
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

// GET ROUTE -> Current learner profile (Authenticated Learner) or directory lists (Admin Only)
export async function GET(req: NextRequest) {
  const fetchtype = new URL(req.url).searchParams.get("fetchtype");

  if (fetchtype === "current") {
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }
    if (sessionCheck.rawPayload !== undefined && sessionCheck.rawPayload !== null) {
      return NextResponse.json(sessionCheck.rawPayload, { status: 200 });
    }
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/current`, {
      stripIdentityQuery: true,
    });
  }

  if (
    fetchtype === "absolute" ||
    fetchtype === "distinct" ||
    fetchtype === "relative"
  ) {
    const auth = await verifyCatalogueMutationAuthorization(req, "DELETE");
    if (!auth.authorized) {
      return auth.response!;
    }
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/${fetchtype}`);
  }

  return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
}
