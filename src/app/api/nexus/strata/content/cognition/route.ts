import { NextRequest, NextResponse } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";
import { verifyCatalogueMutationAuthorization } from "@/lib/auth/catalogueAuthorization";

export interface DynamicStrataResponse<T = unknown> {
  message?: string;
  error?: string;
  data?: T;
  success?: boolean;
}

const STRATA_NAME = "cognition";
const BASE_ROUTE = `/api/castoline/strata/${STRATA_NAME}`;

async function forwardToBackend(
  req: NextRequest,
  method: "POST" | "PUT" | "DELETE" | "GET",
  backendPath: string
): Promise<NextResponse> {
  try {
    const contentType = req.headers.get("content-type") || "";
    const isMultipart = contentType.includes("multipart/form-data");

    let body: BodyInit | undefined;
    const headers: Record<string, string> = {
      ...(await getSiteHeaders()),
    };

    const castoLine = req.headers.get("x-casto-line");
    const castoBadge = req.headers.get("x-casto-badge");
    if (castoLine) headers["x-casto-line"] = castoLine;
    if (castoBadge) headers["x-casto-badge"] = castoBadge;

    if (method !== "GET") {
      if (isMultipart) {
        const formData = await req.formData();
        const auth = await verifyCatalogueMutationAuthorization(req, method, { multipart: true });
        if (!auth.authorized) {
          return auth.response!;
        }
        body = formData;
      } else {
        const raw = await req.text();
        let parsedBody: unknown = {};
        if (raw.trim()) {
          try {
            parsedBody = JSON.parse(raw);
            body = JSON.stringify(parsedBody);
            headers["Content-Type"] = "application/json";
          } catch {
            parsedBody = { rawLength: raw.length };
            body = raw;
            headers["Content-Type"] = "text/plain";
          }
        } else {
          body = "{}";
          headers["Content-Type"] = "application/json";
        }
        const auth = await verifyCatalogueMutationAuthorization(req, method, parsedBody);
        if (!auth.authorized) {
          return auth.response!;
        }
      }
    }

    const backendBaseUrl = getBackendBaseUrl();
    const queryParams = method === "GET" ? new URL(req.url).searchParams.toString() : "";
    const url = `${backendBaseUrl}${backendPath}${queryParams ? `?${queryParams}` : ""}`;

    const backendResponse = await fetch(url, {
      method,
      headers,
      body,
      redirect: "manual",
    });

    const responseBody: DynamicStrataResponse = await backendResponse
      .json()
      .catch(() => ({
        error: "Failed to Parse Backend Response",
      }));

    if ("success" in responseBody && responseBody.success === false) {
      responseBody.error = responseBody.message ?? "Unknown Backend Error";
    }

    return NextResponse.json(responseBody, { status: backendResponse.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proxy error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return forwardToBackend(req, "POST", `${BASE_ROUTE}/store`);
}

export async function PUT(req: NextRequest) {
  return forwardToBackend(req, "PUT", `${BASE_ROUTE}/update`);
}

export async function DELETE(req: NextRequest) {
  return forwardToBackend(req, "DELETE", `${BASE_ROUTE}/delete`);
}

export async function GET(req: NextRequest) {
  const fetchtype = new URL(req.url).searchParams.get("fetchtype");

  if (fetchtype === "absolute" || fetchtype === "distinct" || fetchtype === "relative") {
    return forwardToBackend(req, "GET", `${BASE_ROUTE}/list/${fetchtype}`);
  }

  return NextResponse.json({ error: "Invalid Fetchtype" }, { status: 400 });
}
