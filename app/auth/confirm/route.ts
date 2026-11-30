import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point for links in our emails (password reset). The link carries a one-time
 * `token_hash` the server can read — unlike Supabase's default links, which put the session
 * after `#` where only the browser sees it. Verifies it, sets the session cookie, then goes
 * straight to `next` (the "Set a new password" modal for resets).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "recovery") as EmailOtpType;
  const next = searchParams.get("next") ?? "/?modal=reset";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/?modal=reset";

  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
  }

  // Expired or already-used link → ask for a fresh one.
  return NextResponse.redirect(`${origin}/?modal=forgot&error=expired`);
}
