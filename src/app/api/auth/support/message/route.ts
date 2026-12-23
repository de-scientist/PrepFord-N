// src\app\api\auth\support\message\route.ts
import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
  isRedirectResponse,
} from "@/lib/config/backendTransport";
import { verifyLearnerSession } from "@/lib/auth/learnerAuthorization";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const STRATA_GROUP = "support";
const STRATA_NAME = "message";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}`;

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string
): Promise<NextResponse> {
  try {
    let body: unknown = {};
    if (method !== "GET") {
      body = await req.json().catch(() => ({}));
    }

    const backendBaseUrl = getBackendBaseUrl();
    const queryParams = method === "GET" ? new URL(req.url).searchParams.toString() : "";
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
      return NextResponse.json({ error: "Unauthorized: Backend redirect rejected." }, { status: 401 });
    }

    const responseBody: DynamicStrataResponse = await backendResponse.json().catch(() => ({
      error: "Failed to Parse Backend Response ⚓",
    }));

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    if (err instanceof BackendTransportUnavailableError) {
      return NextResponse.json(
        { error: "Support service temporarily unavailable" },
        { status: 503 }
      );
    }
    const errorMsg = err instanceof Error ? err.message : `Unknown ${method} error`;
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

// POST -> Store support message
export async function POST(req: NextRequest) {
  const session = await verifyLearnerSession(req);
  if (!session.authenticated) return session.response!;
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`);
}

// PUT -> Update support message client status
export async function PUT(req: NextRequest) {
  const session = await verifyLearnerSession(req);
  if (!session.authenticated) return session.response!;
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`);
}

// DELETE -> Not supported by CastoLineSystemUserHeed for support messages
export async function DELETE() {
  return NextResponse.json(
    { error: "Method Not Allowed: Support message deletion is not supported." },
    { status: 405 }
  );
}

// GET -> list [ Supports current | distinct | relative ]
export async function GET(req: NextRequest) {
  const fetchtype = new URL(req.url).searchParams.get("fetchtype");

  if (fetchtype !== "distinct" && fetchtype !== "relative" && fetchtype !== "current") {
    return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
  }

  const session = await verifyLearnerSession(req);
  if (!session.authenticated) return session.response!;

  return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/${fetchtype}`);
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────