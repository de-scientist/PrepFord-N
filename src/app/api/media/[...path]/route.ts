import { NextRequest } from "next/server";
import { getBackendBaseUrl } from "@/lib/api/api/api";
import { getSiteHeaders } from "@/lib/config/siteHeaders";

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

/**
 * Validates that media proxy path segments contain no traversal, protocol injection,
 * backslashes, or control characters.
 */
function isSafeMediaPath(segments: string[]): boolean {
  if (!segments || segments.length === 0) return false;
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || seg.includes("..")) return false;
    if (seg.includes("\\") || seg.includes("://") || seg.includes("\0")) return false;
    if (!SAFE_SEGMENT_RE.test(seg)) return false;
  }
  return true;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;

  if (!isSafeMediaPath(path)) {
    return new Response("Invalid media path", { status: 400 });
  }

  const backend = getBackendBaseUrl();
  const filePath = path.join("/");
  const url = `${backend}/${filePath}`;

  const headers: Record<string, string> = {
    ...(await getSiteHeaders()),
  };
  const castoLine = req.headers.get("x-casto-line");
  const castoBadge = req.headers.get("x-casto-badge");
  if (castoLine) headers["x-casto-line"] = castoLine;
  if (castoBadge) headers["x-casto-badge"] = castoBadge;

  const res = await fetch(url, {
    headers,
    redirect: "manual",
  });

  if (
    res.status === 301 ||
    res.status === 302 ||
    res.status === 303 ||
    res.status === 307 ||
    res.status === 308 ||
    res.type === "opaqueredirect"
  ) {
    return new Response("Forbidden redirect", { status: 403 });
  }

  if (!res.ok) {
    return new Response("Media resource not found", { status: res.status === 401 || res.status === 403 ? res.status : 404 });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") || "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
