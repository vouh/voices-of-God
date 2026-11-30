import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile, saveUsername } from "@/app/actions";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile();
  if (profile.username) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <p className="font-display text-2xl font-semibold text-olive-deep">Voices of God</p>
      <h1 className="mt-6 font-display text-3xl font-semibold text-ink">
        Welcome — what should we call you?
      </h1>
      <p className="mt-2 text-ink/70">Pick a username for your dashboard and reminder emails.</p>

      <form action={saveUsername} className="mt-8 space-y-4">
        <label htmlFor="username" className="block text-sm font-medium text-ink/80">
          Username
        </label>
        <input
          id="username"
          name="username"
          required
          minLength={2}
          maxLength={40}
          placeholder="e.g. Grace"
          className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 outline-none ring-olive/30 focus:ring-2"
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-olive py-3 font-medium text-parchment hover:bg-olive-deep"
        >
          Continue
        </button>
      </form>
    </main>
  );
}
