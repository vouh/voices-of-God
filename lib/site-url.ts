import { headers } from "next/headers";

function fromEnv(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured && !/localhost|127\.0\.0\.1/i.test(configured)) return configured;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  return configured ?? null;
}

/** Sync origin for emails/cron (no request context). */
export function getPublicSiteUrlSync(): string {
  return fromEnv() ?? "http://localhost:3000";
}

/**
 * Public site origin for emails and auth redirects.
 * Prefer NEXT_PUBLIC_SITE_URL when it isn't localhost; otherwise use the
 * incoming request host (so Vercel production works even if SITE_URL is still localhost).
 */
export async function getSiteUrl(): Promise<string> {
  const preferred = fromEnv();
  if (preferred && !/localhost|127\.0\.0\.1/i.test(preferred)) return preferred;

  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (process.env.VERCEL ? "https" : "http");
    if (host) return `${proto}://${host}`;
  } catch {
    // headers() unavailable outside a request (scripts)
  }

  return preferred ?? "http://localhost:3000";
}
