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

  let profile = await prisma.profile.findUnique({ where: { id: user.id } }).catch(() => null);
  if (!profile) {
    profile = await prisma.profile
      .create({
        data: { id: user.id, email: user.email ?? "" },
      })
      .catch(() => null);
  }

  const mustChange =
    profile?.must_change_password || user.user_metadata?.must_change_password === true;

  if (mustChange) {
    return NextResponse.redirect(`${origin}/?modal=change-password`);
  }
  if (!profile?.username) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  // Enroll + check-in routing — never block the user on the landing page if these fail.
  try {
    await ensureEnrollments(user.id);
  } catch (err) {
    console.error("post-login enrollments", err);
  }

  try {
    const { pending } = await loadUserToday(user.id);
    if (pending.length) {
      return NextResponse.redirect(`${origin}/check-in`);
    }
  } catch (err) {
    console.error("post-login today", err);
  }

  return NextResponse.redirect(`${origin}/dashboard`);
}
