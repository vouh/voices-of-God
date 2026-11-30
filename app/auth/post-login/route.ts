import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { origin } = new URL(request.url);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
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
    return NextResponse.redirect(`${origin}/change-password`);
  }
  if (!profile.username) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }
  return NextResponse.redirect(`${origin}/dashboard`);
}
