import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyLearnerSession } from "@/lib/auth/learnerAuthorization";

export interface DestroyAccountResponse {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    // 1. Require verified active session server-side
    const sessionCheck = await verifyLearnerSession(req);
    if (!sessionCheck.authenticated) {
      return sessionCheck.response!;
    }

    const body = (await req.json().catch(() => null)) as {
      guidId?: string;
      email?: string;
      reason?: string | null;
    } | null;

    const guidId = body?.guidId?.trim();
    const email = body?.email?.trim();
    const reason = body?.reason ?? null;

    if (!guidId || !email) {
      return NextResponse.json(
        { error: "guidId and email are required" },
        { status: 400 }
      );
    }

    // 2. Enforce learner ownership: caller may only destroy their own verified account
    const learner = sessionCheck.learner;
    if (learner?.guidId && learner.guidId.toLowerCase() !== guidId.toLowerCase()) {
      return NextResponse.json(
        { error: "Forbidden: Account identifier does not match the authenticated session." },
        { status: 403 }
      );
    }
    if (learner?.email && learner.email.toLowerCase() !== email.toLowerCase()) {
      return NextResponse.json(
        { error: "Forbidden: Account email does not match the authenticated session." },
        { status: 403 }
      );
    }

    const backendBaseUrl = getBackendBaseUrl();
    const backendUrl = `${backendBaseUrl}/api/castoline/auth/account/destroy`;

    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await getSiteHeaders()),
        cookie: req.headers.get("cookie") ?? "",
        "x-casto-line": req.headers.get("x-casto-line") ?? "",
        "x-casto-badge": req.headers.get("x-casto-badge") ?? "",
      },
      body: JSON.stringify({ guidId, email, reason }),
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
        { error: "Unauthorized: Backend redirect rejected." },
        { status: 401 }
      );
    }

    const responseBody: DestroyAccountResponse =
      await backendResponse.json().catch(() => ({
        error: "Failed to parse backend response",
      }));

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Account deletion failed" },
      { status: 500 }
    );
  }
}
