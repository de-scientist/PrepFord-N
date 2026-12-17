import { NextRequest, NextResponse } from "next/server";
import {
  validateNclexPathwayParam,
  verifyLearnerSession,
} from "@/lib/auth/learnerAuthorization";
import { buildGroundedLearningContext } from "@/lib/ai/contextBuilder";
import { AiProviderError, getPrepFordAiProvider } from "@/lib/ai/geminiProvider";
import { orchestratePrepFordAiMessage } from "@/lib/ai/orchestrator";
import type { AiChatMessage, AiPageContext } from "@/lib/ai/types";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateLimitBuckets = new Map<string, number[]>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(key) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitBuckets.set(key, timestamps);
  return true;
}

function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get("origin")?.trim();
  if (!origin) return true;
  const host = req.headers.get("host")?.trim();
  if (!host) return true;
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production" && !isSameOriginRequest(req)) {
    return NextResponse.json(
      {
        success: false,
        code: "FORBIDDEN_ORIGIN",
        error: "Cross-origin AI requests are not permitted.",
      },
      { status: 403 }
    );
  }

  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      {
        success: false,
        code: "RATE_LIMITED",
        error: "Too many AI requests. Please wait a minute and try again.",
        retryable: true,
      },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, code: "INVALID_JSON", error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 4000) {
    return NextResponse.json(
      {
        success: false,
        code: "INVALID_MESSAGE",
        error: "Message is required and must be 4000 characters or fewer.",
      },
      { status: 400 }
    );
  }

  const pathwayCheck = validateNclexPathwayParam(
    typeof body.pathway === "string" ? body.pathway : null,
    { required: true }
  );
  if (!pathwayCheck.valid || !pathwayCheck.pathway) {
    return pathwayCheck.response!;
  }

  const hasSessionHeaders =
    Boolean(req.headers.get("x-casto-line")?.trim()) &&
    Boolean(req.headers.get("x-casto-badge")?.trim());

  // In production, always require a verified learner session.
  // In non-production dev/test environments, verify if headers are supplied.
  if (process.env.NODE_ENV === "production" || hasSessionHeaders) {
    const session = await verifyLearnerSession(req);
    if (!session.authenticated) {
      return session.response!;
    }
    if (session.learner?.pathway && session.learner.pathway !== pathwayCheck.pathway) {
      return NextResponse.json(
        {
          success: false,
          code: "PATHWAY_MISMATCH",
          error: "Forbidden: Cross-pathway AI context access is not permitted.",
        },
        { status: 403 }
      );
    }
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history: Pick<AiChatMessage, "role" | "content">[] = rawHistory
    .slice(-12)
    .filter(
      (item): item is { role: "user" | "assistant"; content: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string"
    )
    .map((item) => ({
      role: item.role,
      content: item.content.slice(0, 4000),
    }));

  const grounded = buildGroundedLearningContext(
    pathwayCheck.pathway,
    (body.pageContext as Partial<AiPageContext> | null) ?? null
  );

  try {
    const result = await orchestratePrepFordAiMessage({
      message,
      pathway: pathwayCheck.pathway,
      history,
      pageContext: grounded.sanitizedPageContext,
      groundedContextSummary: grounded.summaryText,
      provider: getPrepFordAiProvider(),
    });

    return NextResponse.json(
      {
        success: true,
        pathway: pathwayCheck.pathway,
        reply: result.reply,
        proposedAction: result.proposedAction ?? null,
        model: result.model,
        assessmentIntegrityRestricted: grounded.assessmentIntegrityRestricted,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof AiProviderError) {
      return NextResponse.json(
        {
          success: false,
          code: err.code,
          error: err.message,
          retryable: err.retryable,
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        success: false,
        code: "INTERNAL_ERROR",
        error: "Unable to complete PrepFord AI request.",
      },
      { status: 500 }
    );
  }
}
