// D:\Estupendo\FastAPI\skewblanc\frontend\src\app\api\system\developer\route.ts
import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api"; // your helper function
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";

export interface SeedDeveloperResponse {
  message?: string;
  error?: string;
}

export async function POST(req: NextRequest) {
  try {
    // Parse request body (if any)
    const body = await req.json().catch(() => ({}));

    const authCheck = await verifyCatalogueMutationAuthorization(req, "POST", body);
    if (!authCheck.authorized) {
      return authCheck.response!;
    }

    // Build backend URL
    const backendBaseUrl = getBackendBaseUrl(); // e.g., "http://127.0.0.1:8000"
    const backendUrl = `${backendBaseUrl}/api/castoline/system/user/developer/seed`;

    console.log("🌱 [developerRoute] Forwarding POST to:", backendUrl);

    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(await getSiteHeaders()),
    };
    if (castoLine) headers["x-casto-line"] = castoLine;
    if (castoBadge) headers["x-casto-badge"] = castoBadge;

    // Forward request to backend with manual redirect handling
    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      redirect: "manual",
    });

    if (
      backendResponse.status >= 300 &&
      backendResponse.status < 400
    ) {
      return NextResponse.json(
        { error: "Upstream redirect rejected for seed endpoint." },
        { status: 502 }
      );
    }

    const responseBody: SeedDeveloperResponse = await backendResponse.json().catch(() => ({
      error: "Failed to Parse Backend Response ⚓",
    }));

    console.log("📌 Backend Response Status : ", backendResponse.status);

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Unknown seed error";
    console.error("❌ [developerRoute] Error seeding developer:", errorMsg);
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
