import { NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import {
  BackendTransportUnavailableError,
  fetchWithBackendRetry,
} from "@/lib/config/backendTransport";

export async function GET(request: Request) {
  try {
    const backendBaseUrl = getBackendBaseUrl();
    const backendUrl = `${backendBaseUrl}/api/castoline/system/user/list/current`;

    //  EXTRACT SESSION HEADERS FIRST
    const castoLine = request.headers.get("x-casto-line");
    const castoBadge = request.headers.get("x-casto-badge");

    // Sanitize diagnostic output - never log active session tokens or raw auth headers
    console.log("➡️ Forwarding Session Headers :", {
      hasCastoLine: Boolean(castoLine),
      hasCastoBadge: Boolean(castoBadge),
    });

    const response = await fetchWithBackendRetry(backendUrl, {
      method: "GET",
      headers: {
        ...(await getSiteHeaders()),
        ...(castoLine ? { "x-casto-line": castoLine } : {}),
        ...(castoBadge ? { "x-casto-badge": castoBadge } : {}),
      },
      redirect: "manual",
    });

    // Handle 3xx restoration redirects without crashing (DEF-02)
    if (
      response.status === 301 ||
      response.status === 302 ||
      response.status === 303 ||
      response.status === 307 ||
      response.status === 308 ||
      response.type === "opaqueredirect"
    ) {
      return NextResponse.json({ logged_in: false }, { status: 200 });
    }

    // Unauthenticated or unauthorized responses
    if (response.status === 401 || response.status === 403) {
      return NextResponse.json({ logged_in: false }, { status: 200 });
    }

    // Preserve genuine upstream backend server failures (5xx)
    if (response.status >= 500) {
      return NextResponse.json(
        { logged_in: false, error: "Backend service error" },
        { status: response.status }
      );
    }

    // Handle other non-OK responses
    if (!response.ok) {
      return NextResponse.json(
        { logged_in: false, error: `Upstream error: ${response.status}` },
        { status: response.status }
      );
    }

    // Read response text safely to avoid HTML or empty body parsing errors
    const text = await response.text();
    const trimmed = text ? text.trim() : "";

    if (!trimmed) {
      // Empty response body
      return NextResponse.json({ logged_in: false }, { status: 200 });
    }

    // Detect HTML responses (prevent SyntaxError)
    const contentType = response.headers.get("content-type") || "";
    const isHtml = contentType.includes("text/html") || trimmed.startsWith("<");

    if (isHtml) {
      return NextResponse.json({ logged_in: false }, { status: 200 });
    }

    try {
      const data = JSON.parse(trimmed) as Record<string, unknown>;
      const hasUserPayload = Boolean(
        data &&
          typeof data === "object" &&
          (data.user || data.data || data.id || data.guidId || data.email)
      );
      const loggedIn =
        typeof data.logged_in === "boolean"
          ? data.logged_in
          : data.success !== false && hasUserPayload;
      return NextResponse.json({ ...data, logged_in: loggedIn }, { status: 200 });
    } catch {
      return NextResponse.json(
        { logged_in: false, error: "Malformed backend response" },
        { status: 502 }
      );
    }

  } catch (error) {
    if (error instanceof BackendTransportUnavailableError) {
      console.error("➡️ Session Route Transport Error :", error.message);
      return NextResponse.json(
        { logged_in: false, error: "Backend service temporarily unavailable" },
        { status: 503 }
      );
    }
    const message = error instanceof Error ? error.message : "Session verification failed";
    console.error("➡️ Session Route Error :", message);
    return NextResponse.json({ logged_in: false, error: "Internal server error" }, { status: 500 });
  }
}

// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────




// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The End By : B.L.S.M.C ;  The Winds Chase Us ⚓
// ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
