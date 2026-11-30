import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { ensureEnrollments } from "@/lib/schedule";
import { loadUserToday } from "@/lib/today";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/?modal=login`);
  }

  let profile = await prisma.profile.findUnique({ where: { id: user.id } });
  if (!profile) {
    profile = await prisma.profile.create({
      data: { id: user.id, email: user.email ?? "" },
    });
  }

  const mustChange =
    profile.must_change_password || user.user_metadata?.must_change_password === true;

  if (mustChange) {
    return NextResponse.redirect(`${origin}/?modal=change-password`);
  }
  if (!profile.username) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  // Greet with a quick check-in when today's activities are still unanswered.
  await ensureEnrollments(user.id);
  const { pending } = await loadUserToday(user.id).catch(() => ({ pending: [] }));
  return NextResponse.redirect(`${origin}${pending.length ? "/check-in" : "/dashboard"}`);
}
