import { NextRequest, NextResponse } from "next/server";
import {
  verifyLearnerSession,
  validateNclexPathwayParam,
} from "@/lib/auth/learnerAuthorization";
import {
  buildPathwayCuratedDecks,
  computeSm2Schedule,
  RecallRating,
  SM2_DEFAULT_EASE,
} from "@/lib/learner/sm2Scheduler";

const MISSING_FLASHCARD_PERSISTENCE_CONTRACT =
  "POST /api/castoline/strata/study/flashcards/review";

/**
 * GET /api/learner/flashcards?pathway=NCLEX_RN|NCLEX_PN
 *
 * Returns pathway-scoped curated study-guide flashcard decks for an authenticated learner.
 * Explicitly declares persistenceSupported: false because the hosted Castoline .NET backend
 * does not yet expose a flashcard review persistence endpoint.
 */
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams;

  const pathwayCheck = validateNclexPathwayParam(params.get("pathway"), {
    required: true,
  });
  if (!pathwayCheck.valid) {
    return pathwayCheck.response!;
  }

  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated) {
    return sessionCheck.response!;
  }

  if (
    sessionCheck.learner?.pathway &&
    pathwayCheck.pathway &&
    sessionCheck.learner.pathway !== pathwayCheck.pathway
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway flashcard access is not permitted.",
      },
      { status: 403 }
    );
  }

  const decks = buildPathwayCuratedDecks(pathwayCheck.pathway!);

  return NextResponse.json(
    {
      success: true,
      pathway: pathwayCheck.pathway,
      persistenceSupported: false,
      missingBackendContract: MISSING_FLASHCARD_PERSISTENCE_CONTRACT,
      data: {
        decks,
        totalDecks: decks.length,
        totalCards: decks.reduce((sum, d) => sum + d.cards.length, 0),
      },
    },
    { status: 200 }
  );
}

/**
 * POST /api/learner/flashcards
 *
 * Validates a flashcard review submission (session, pathway isolation, answerRevealed, rating),
 * computes the canonical PrepFord SM-2 schedule, and honestly reports 501 Not Implemented for
 * backend persistence until the hosted Castoline .NET backend adds the flashcard review endpoint.
 */
export async function POST(req: NextRequest) {
  const sessionCheck = await verifyLearnerSession(req);
  if (!sessionCheck.authenticated) {
    return sessionCheck.response!;
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Bad Request: Review payload is required." },
      { status: 400 }
    );
  }

  const pathwayCheck = validateNclexPathwayParam(String(body.pathway ?? ""), {
    required: true,
  });
  if (!pathwayCheck.valid) {
    return pathwayCheck.response!;
  }

  if (
    sessionCheck.learner?.pathway &&
    pathwayCheck.pathway &&
    sessionCheck.learner.pathway !== pathwayCheck.pathway
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway flashcard review is not permitted.",
      },
      { status: 403 }
    );
  }

  const cardId = typeof body.cardId === "string" ? body.cardId.trim() : "";
  const expectedPrefix =
    pathwayCheck.pathway === "NCLEX_RN" ? "nclex-rn:" : "nclex-pn:";
  if (!cardId || !cardId.startsWith(expectedPrefix)) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Flashcard does not belong to the requested NCLEX pathway.",
      },
      { status: 403 }
    );
  }

  if (body.answerRevealed !== true) {
    return NextResponse.json(
      {
        success: false,
        error: "Bad Request: Answer must be revealed before submitting a recall rating.",
      },
      { status: 400 }
    );
  }

  const rating = Number(body.rating);
  if (
    !Number.isInteger(rating) ||
    rating < RecallRating.Again ||
    rating > RecallRating.Easy
  ) {
    return NextResponse.json(
      {
        success: false,
        error: "Bad Request: Recall rating must be 0 (Again), 1 (Hard), 2 (Good), or 3 (Easy).",
      },
      { status: 400 }
    );
  }

  const previousIntervalDays = Number(body.previousIntervalDays ?? 0);
  const previousEaseFactor = Number(body.previousEaseFactor ?? SM2_DEFAULT_EASE);
  const previousRepetitionCount = Number(body.previousRepetitionCount ?? 0);

  const computedSchedule = computeSm2Schedule(
    rating as RecallRating,
    previousIntervalDays,
    previousEaseFactor,
    previousRepetitionCount,
    new Date()
  );

  return NextResponse.json(
    {
      success: false,
      persistenceSupported: false,
      missingBackendContract: MISSING_FLASHCARD_PERSISTENCE_CONTRACT,
      error:
        "Backend flashcard review persistence is not yet available on the hosted PrepFord backend API.",
      computedSchedule,
    },
    { status: 501 }
  );
}
