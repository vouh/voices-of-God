import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%233d5a45' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <header className="relative z-10 mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <p className="font-display text-2xl font-semibold tracking-wide text-olive-deep">
          Voices of God
        </p>
        <div className="flex gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-olive-deep hover:bg-sand/60"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-olive px-4 py-2 text-sm font-medium text-parchment hover:bg-olive-deep"
          >
            Create account
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto flex max-w-3xl flex-col items-start px-6 pb-24 pt-16 md:pt-28">
        <p className="animate-fade-up text-sm font-medium uppercase tracking-[0.2em] text-gold">
          Four-week journey
        </p>
        <h1 className="animate-fade-up-delay mt-4 font-display text-5xl font-semibold leading-tight text-ink md:text-6xl">
          Voices of God
        </h1>
        <p className="animate-fade-up-delay-2 mt-6 max-w-xl text-lg leading-relaxed text-ink/80">
          A simple tracker for daily prayer, Bible reading, worship, and weekly growth —
          Category 1 personal spiritual habits and Category 2 ministry foundations, with
          gentle email reminders so you never lose the thread.
        </p>
        <div className="animate-fade-up-delay-2 mt-10 flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-olive px-6 py-3 text-base font-medium text-parchment shadow-sm transition hover:bg-olive-deep"
          >
            Begin the journey
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-olive/30 bg-white/50 px-6 py-3 text-base font-medium text-olive-deep backdrop-blur hover:bg-white/80"
          >
            I already have an account
          </Link>
        </div>
      </section>
    </main>
  );
}
