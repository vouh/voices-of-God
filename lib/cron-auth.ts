/**
 * Checks `Authorization: Bearer <CRON_SECRET>` for the scheduled-job endpoints.
 * Tolerant of copy-paste slips: surrounding spaces, line breaks and quotes are ignored
 * on both the env var and the header.
 */
function clean(value: string | null | undefined) {
  return (value ?? "").trim().replace(/^["']|["']$/g, "").trim();
}

export function isCronAuthorized(request: Request): boolean {
  const secret = clean(process.env.CRON_SECRET);
  if (!secret) return false;
  const header = (request.headers.get("authorization") ?? "").trim();
  const token = clean(header.replace(/^Bearer\s+/i, ""));
  return /^Bearer\s+/i.test(header) && token === secret;
}
