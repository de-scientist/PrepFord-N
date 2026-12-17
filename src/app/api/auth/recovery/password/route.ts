import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api"; // helper function to get backend URL
import { isRedirectResponse } from "@/lib/config/backendTransport";
import { getSiteHeaders } from "@/lib/config/siteHeaders";

// Type definitions for incoming password recovery request
export type PasswordRecoveryRequest =
  | {
    step: "request";
    email: string;
    context: "password";
  }
  | {
    step: "verify";
    email: string;
    code: string;
    context: "password";
  }
  | {
    step: "reset";
    email: string;
    code: string;
    context: "password";
    loginMethod: "password" | "pin" | "both";
    password?: string;
    passwordConfirmation?: string;
    pin?: string;
    pinConfirmation?: string;
  };

// Expected backend response type
export interface RecoveryResponse {
  redirect_url?: string;
  error?: string;
  message?: string;
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // Parse incoming request body
    const body: PasswordRecoveryRequest = await req.json();

    const backendBaseUrl = getBackendBaseUrl();
    const stepConfig: Record<
      PasswordRecoveryRequest["step"],
      { method: "POST" | "PUT" | "DELETE"; path: string }
    > = {
      request: { method: "POST", path: "/api/castoline/strata/support/password/store" },
      verify: { method: "PUT", path: "/api/castoline/strata/support/password/update" },
      reset: { method: "DELETE", path: "/api/castoline/strata/support/password/delete" },
    };
    const target = stepConfig[body.step];
    if (!target) {
      return NextResponse.json({ error: "Invalid recovery step." }, { status: 400 });
    }
    const backendUrl = `${backendBaseUrl}${target.path}`;

    // Log sanitized diagnostics (never log passwords, PINs, recovery codes, or raw response bodies)
    console.log("💡 [recovery/password route] Forwarding request to:", backendUrl, {
      method: target.method,
      step: body.step,
      context: body.context,
      hasEmail: Boolean(body.email),
    });

    // Forward request to the actual backend (never follow redirects with credentials)
    const backendResponse = await fetch(backendUrl, {
      method: target.method,
      headers: {
        "Content-Type": "application/json",
        ...(await getSiteHeaders()),
      },
      body: JSON.stringify(body),
      redirect: "manual",
    });

    if (isRedirectResponse(backendResponse)) {
      return NextResponse.json(
        { error: "Password recovery backend returned an unexpected redirect" },
        { status: 502 }
      );
    }

    // Log the backend response status only
    console.log("💡 [recovery/password route] Backend response status:", backendResponse.status);
    const responseBody = await backendResponse.json().catch(() => ({
      error: "Failed to Parse Backend Response ⚓",
    }));

    // Return data to frontend
    return NextResponse.json(responseBody, { status: backendResponse.status });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Password recovery failed";
    console.error("❌ [recovery/password route] Password recovery API route error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────