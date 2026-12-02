import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  verifyLearnerSession,
  validateNclexPathwayParam,
} from "@/lib/auth/learnerAuthorization";

const BACKEND_PATH = "/api/castoline/strata/assessment/exams/diy/learning/store";
const ALLOWED_DIY_MODES = new Set(["practice", "tutor", "review", "exam", "test"]);

// POST ROUTE -> Store a DIY Learning Exam (Authenticated Learner + Pathway-Scoped)
export async function POST(req: NextRequest) {
  try {
    // 1. Verify active learner session server-side
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }

    // 2. Parse & validate request payload
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object" || Object.keys(body).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Bad Request: A valid DIY exam configuration payload is required.",
        },
        { status: 400 }
      );
    }

    // 3. Validate pathway / segment against strict NCLEX-RN / NCLEX-PN allowlist
    const rawPathway = (
      body.segment ??
      body.pathway ??
      body.programGuidId ??
      body.assessmentGuidId ??
      ""
    ) as string;

    const pathwayCheck = validateNclexPathwayParam(String(rawPathway || ""), {
      required: true,
    });
    if (!pathwayCheck.valid) {
      return pathwayCheck.response!;
    }

    // Enforce backend-declared learner pathway binding if present
    if (
      sessionCheck.learner?.pathway &&
      pathwayCheck.pathway &&
      sessionCheck.learner.pathway !== pathwayCheck.pathway
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden: Cannot launch a DIY practice exam for a different NCLEX pathway.",
        },
        { status: 403 }
      );
    }

    // 4. Validate mode if supplied
    if (body.mode !== undefined && body.mode !== null) {
      const normalizedMode = String(body.mode).trim().toLowerCase();
      if (!ALLOWED_DIY_MODES.has(normalizedMode)) {
        return NextResponse.json(
          {
            success: false,
            error: "Bad Request: Unsupported exam launch mode.",
          },
          { status: 400 }
        );
      }
    }

    // 5. Validate question count bounds if supplied
    const rawQuestionCount = body.questionsCount ?? body.questionCount ?? body.totalQuestions;
    if (rawQuestionCount !== undefined && rawQuestionCount !== null && rawQuestionCount !== "") {
      const count = Number(rawQuestionCount);
      if (!Number.isFinite(count) || count < 1 || count > 300) {
        return NextResponse.json(
          {
            success: false,
            error: "Bad Request: Question count must be between 1 and 300.",
          },
          { status: 400 }
        );
      }
    }

    // 6. Forward to hosted backend preserving subscription & authorization gates
    const url = `${getBackendBaseUrl()}${BACKEND_PATH}`;

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(await getSiteHeaders()),
    };

    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");
    if (castoLine) headers["x-casto-line"] = castoLine;
    if (castoBadge) headers["x-casto-badge"] = castoBadge;

    const sanitizedPayload = {
      ...body,
      segment: pathwayCheck.pathway,
    };

    const backendResponse = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(sanitizedPayload),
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

    const responseBody = await backendResponse.json().catch(() => ({
      error: "Failed to Parse Backend Response",
    }));

    if (responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error";
    }

    if (responseBody?.errors && !responseBody.error) {
      responseBody.error = Object.values(responseBody.errors as Record<string, string[]>)
        .flat()
        .join(" | ");
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Unknown POST error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
