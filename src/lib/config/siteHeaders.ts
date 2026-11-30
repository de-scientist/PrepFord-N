import "server-only";
import { headers } from "next/headers";
import { APP_DOMAIN, SITE_HEADER_NAME } from "./config";

export async function getSiteHeaders(): Promise<Record<string, string>> {
  let h: { get: (name: string) => string | null } | null = null;
  try {
    h = await headers();
  } catch {
    // Graceful fallback when executed in non-request contexts (e.g. testing or background tasks)
    h = null;
  }

  const siteKey = (process.env.SKEW_LINE_APP_KEY || "").trim();
  const siteDomain = (process.env.SKEW_LINE_APP_DOMAIN || APP_DOMAIN).trim();
  return {
    "x-site-key": siteKey,
    "x-site-domain": siteDomain,
    "x-site-name": SITE_HEADER_NAME,
    "x-site-path": h?.get("x-current-path") || "",
    "x-site-ip-address": h?.get("x-current-ip") || "",
    "x-site-location": h?.get("x-current-location") || "",
    "x-site-country": h?.get("x-current-country") || "",
    "x-site-brouser": h?.get("x-current-ua") || "",
    "x-site-time": new Date().toISOString(),
    "x-site-referrer": h?.get("x-current-referrer") || "",
    "x-site-mobile": h?.get("x-current-mobile") || "",
    "x-site-request-id": h?.get("x-current-request-id") || crypto.randomUUID(),
    "x-site-session-id": h?.get("x-current-session-id") || "",
  };
}
