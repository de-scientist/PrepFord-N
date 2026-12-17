import { NextRequest, NextResponse } from "next/server";
import {
  validateNclexPathwayParam,
  verifyLearnerSession,
} from "@/lib/auth/learnerAuthorization";

const MISSING_COMMUNITY_BACKEND_CONTRACT =
  "/api/castoline/strata/community/*";

export async function GET(req: NextRequest) {
  const pathwayParam = new URL(req.url).searchParams.get("pathway");
  const pathwayCheck = validateNclexPathwayParam(pathwayParam, { required: true });
  if (!pathwayCheck.valid || !pathwayCheck.pathway) {
    return pathwayCheck.response!;
  }

  const hasSessionHeaders =
    Boolean(req.headers.get("x-casto-line")?.trim()) &&
    Boolean(req.headers.get("x-casto-badge")?.trim());

  if (process.env.NODE_ENV === "production" || hasSessionHeaders) {
    const session = await verifyLearnerSession(req);
    if (!session.authenticated) {
      return session.response!;
    }
    if (session.learner?.pathway && session.learner.pathway !== pathwayCheck.pathway) {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden: Cross-pathway community access is not permitted.",
        },
        { status: 403 }
      );
    }
  }

  return NextResponse.json(
    {
      success: true,
      pathway: pathwayCheck.pathway,
      backendPersistenceSupported: false,
      missingBackendContract: MISSING_COMMUNITY_BACKEND_CONTRACT,
      availableForumRoutes: "/api/castoline/users/forum/*",
      contractStatus: "CONTRACT_UNVERIFIED",
      sharedFreeInteractionLimit: 10,
      posts: [],
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { success: false, error: "Invalid community request payload." },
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

  const session = await verifyLearnerSession(req);
  if (!session.authenticated) {
    return session.response!;
  }

  if (session.learner?.pathway && session.learner.pathway !== pathwayCheck.pathway) {
    return NextResponse.json(
      {
        success: false,
        error: "Forbidden: Cross-pathway community posting is not permitted.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      success: false,
      pathway: pathwayCheck.pathway,
      backendPersistenceSupported: false,
      missingBackendContract: MISSING_COMMUNITY_BACKEND_CONTRACT,
      availableForumRoutes: "/api/castoline/users/forum/*",
      contractStatus: "CONTRACT_UNVERIFIED",
      error:
        "Not Implemented: Live .NET backend community persistence endpoint is not yet available.",
    },
    { status: 501 }
  );
}
