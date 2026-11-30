import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updatePasswordFromReset } from "@/app/actions";
import { PasswordForm } from "@/components/PasswordForm";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/forgot-password?error=expired");

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 font-display text-2xl font-semibold text-olive-deep">
        Voices of God
      </Link>
      <h1 className="font-display text-3xl font-semibold text-ink">Set a new password</h1>
      <p className="mt-2 text-ink/70">
        Pick a secure password — at least 10 characters with upper, lower, number, and
        symbol.
      </p>
      <div className="mt-8">
        <PasswordForm action={updatePasswordFromReset} submitLabel="Update password" />
      </div>
    </main>
  );
}
