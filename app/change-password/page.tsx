import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile, changePassword } from "@/app/actions";
import { PasswordForm } from "@/components/PasswordForm";

export default async function ChangePasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile();
  if (!profile.must_change_password && !user.user_metadata?.must_change_password) {
    redirect(profile.username ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 font-display text-2xl font-semibold text-olive-deep">
        Voices of God
      </Link>
      <h1 className="font-display text-3xl font-semibold text-ink">
        Choose a stronger password
      </h1>
      <p className="mt-2 text-ink/70">
        Your account still uses a temporary password. Set a new one before continuing —
        at least 10 characters with upper, lower, number, and symbol.
      </p>
      <div className="mt-8">
        <PasswordForm action={changePassword} submitLabel="Save new password" />
      </div>
    </main>
  );
}
