import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyLearnerSession } from "@/lib/auth/learnerAuthorization";
import { validateUpsertPayloadIntegrity } from "@/lib/security/assessmentIntegrity";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const STRATA_GROUP = "assessment";
const STRATA_NAME = "exams";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_GROUP}/${STRATA_NAME}`;

const ACTION_GROUP_TO_SEGMENT: Record<string, string> = {
  ExamAnswers: "user/answers",
  ExamActions: "actions",
  QuestionActions: "question/actions",
  ExamLifecycle: "lifecycle",
  ExamPreferences: "preferences",
};

async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string,
  body?: unknown
): Promise<NextResponse> {
  try {
    const backendBaseUrl = getBackendBaseUrl();
    const url = `${backendBaseUrl}${backendPath}`;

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
      body: JSON.stringify(body),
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
        { error: "Unauthorized: Backend session redirect rejected." },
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

    return NextResponse.json(responseBody, {
      status: backendResponse.status,
    });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Unknown upsert error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }

    const body = await req.json().catch(() => ({}));
    const { actionGroup, isDiy } = body as {
      actionGroup?: string;
      isDiy?: boolean;
      [key: string]: unknown;
    };

    if (!actionGroup) {
      return NextResponse.json(
        { error: "Missing actionGroup in request body" },
        { status: 400 }
      );
    }

    const segment = ACTION_GROUP_TO_SEGMENT[actionGroup];
    if (!segment) {
      return NextResponse.json(
        { error: `Unknown actionGroup: ${actionGroup}` },
        { status: 400 }
      );
    }

    const integrityCheck = validateUpsertPayloadIntegrity(body, actionGroup);
    if (!integrityCheck.valid) {
      return NextResponse.json(
        { success: false, error: integrityCheck.error },
        { status: 400 }
      );
    }

    if (isDiy && actionGroup === "ExamPreferences") {
      return NextResponse.json(
        { message: "DIY preferences not persisted" },
        { status: 200 }
      );
    }

    const backendPath = isDiy
      ? `${BASE_ROUTE}/upsert/diy/${segment}`
      : `${BASE_ROUTE}/upsert/${segment}`;
    return forwardToBackend(req, "POST", backendPath, body);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Unknown POST error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
