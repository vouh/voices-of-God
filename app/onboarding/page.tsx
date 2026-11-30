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
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-2xl sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sunny to-coral text-white shadow-md">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
            <path d="M10.5 2h3v6h6v3h-6v11h-3V11h-6V8h6z" />
          </svg>
        </span>
        <h1 className="mt-5 text-2xl font-bold text-navy">Welcome — what should we call you?</h1>
        <p className="mt-2 text-sm text-muted">
          Pick a name for your dashboard and reminder emails. You&rsquo;re joining both tracks:
          daily spiritual habits and building the ministry together.
        </p>

        <form action={saveUsername} className="mt-6 space-y-4">
          <div>
            <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-navy">
              Your name
            </label>
            <input
              id="username"
              name="username"
              required
              minLength={2}
              maxLength={40}
              placeholder="e.g. Grace"
              className="w-full rounded-xl border border-navy/15 bg-canvas px-4 py-3 text-navy outline-none ring-lagoon/30 focus:border-lagoon focus:ring-2"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-lagoon py-3 font-semibold text-white shadow-sm transition hover:bg-lagoon/90"
          >
            Start my journey
          </button>
        </form>
      </div>
    </main>
  );
}
