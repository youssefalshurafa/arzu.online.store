import "server-only";
import { headers } from "next/headers";

/** Origin of the site this request came in on, e.g. https://arzu.example (works locally and on Vercel). */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
}

/**
 * Origin for links sent to customers. Prefers NEXT_PUBLIC_SITE_URL (the public domain), so
 * a link is never a Vercel preview address customers cannot open; falls back to the
 * request's own origin when the variable is unset or points at localhost.
 */
export async function publicSiteOrigin(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (configured && !/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(configured)) return configured;
  return requestOrigin();
}
