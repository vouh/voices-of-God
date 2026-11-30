import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { LandingPage, type LandingModal } from "@/components/LandingPage";

const MODALS = new Set([
  "login",
  "signup",
  "forgot",
  "reset",
  "change-password",
  "about",
]);

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ modal?: string; sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let forceChangePassword = false;
  if (user) {
    // A brief database hiccup shouldn't break the landing page — fall back to auth metadata.
    const profile = await prisma.profile
      .findUnique({ where: { id: user.id } })
      .catch((err) => {
        console.error("HomePage profile lookup failed", err);
        return null;
      });
    forceChangePassword =
      profile?.must_change_password === true ||
      user.user_metadata?.must_change_password === true;

    if (!forceChangePassword && params.modal !== "reset") {
      if (!profile?.username) redirect("/onboarding");
      redirect("/dashboard");
    }
  }

  const raw = params.modal;
  const initialModal =
    forceChangePassword
      ? ("change-password" as LandingModal)
      : raw && MODALS.has(raw)
        ? (raw as LandingModal)
        : null;

  return (
    <LandingPage
      initialModal={initialModal}
      forceChangePassword={forceChangePassword}
      forgotSent={params.sent === "1"}
      resetExpired={params.error === "expired"}
    />
  );
}
