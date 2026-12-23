import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { isRedirectResponse } from "@/lib/config/backendTransport";
import { getSiteHeaders } from "@/lib/config/siteHeaders";

export interface LogoutResponse {
  success?: boolean;
  message?: string;
  destroyedSessions?: number;
  redirect_to?: string;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    const backendBaseUrl = getBackendBaseUrl();
    const { fetchType, targetDashboard } = await req.json();

    // 🔹 Use a Map for DRY route mapping
    const logoutRouteMap = new Map<string, string>([
      ["distinct", "/api/castoline/auth/logout/sessions/distinct"],
      ["relative", "/api/castoline/auth/logout/sessions/relative"],
    ]);

    const logoutPath = logoutRouteMap.get(fetchType);

    if (!logoutPath) {
      return NextResponse.json(
        { error: `Invalid fetchType: ${fetchType}` },
        { status: 400 }
      );
    }

    const castoLine = req.headers.get("x-casto-line")?.trim();
    const castoBadge = req.headers.get("x-casto-badge")?.trim();
    const cookieHeader = req.headers.get("cookie")?.trim();

    if (!castoLine || !castoBadge) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Active session headers are required for logout.",
        },
        { status: 401 }
      );
    }

    const backendUrl = `${backendBaseUrl}${logoutPath}`;

    console.log("🚪 Making POST request to:", backendUrl);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(await getSiteHeaders()),
      "x-casto-line": castoLine,
      "x-casto-badge": castoBadge,
    };
    if (cookieHeader) {
      headers.cookie = cookieHeader;
    }

    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ target_dashboard: targetDashboard }),
      redirect: "manual",
    });

    if (isRedirectResponse(backendResponse)) {
      return NextResponse.json(
        { success: false, error: "Logout backend returned an unexpected redirect" },
        { status: 502 }
      );
    }

    const responseBody: LogoutResponse =
      await backendResponse.json().catch(() => ({
        error: "Failed to parse backend Response 💎",
      }));

    console.log("🚪 Logout backend response status:", backendResponse.status);

    return NextResponse.json(responseBody, {
      status: backendResponse.status,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Logout Failed ⚓" },
      { status: 500 }
    );
  }
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
