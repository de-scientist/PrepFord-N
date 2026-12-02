import { NextResponse } from "next/server";
import { getBackendTransportStatus } from "@/lib/config/backendTransport";

/**
 * Returns non-sensitive backend transport readiness metadata.
 * Raw backend URLs, IP addresses, and credentials are never disclosed to callers.
 */
export async function GET() {
  return NextResponse.json({
    active: process.env.SKEW_LINE_ACTIVE_BACKEND ?? "dotnet",
    backends: {
      fastapi: getBackendTransportStatus(
        process.env.SKEW_LINE_FASTAPI_BASE_URL?.split(",")[1]
      ),
      laravel: getBackendTransportStatus(
        process.env.SKEW_LINE_LARAVEL_BASE_URL?.split(",")[0]
      ),
      dotnet: getBackendTransportStatus(process.env.SKEW_LINE_DOTNET_BASE_URL),
    },
  });
}
