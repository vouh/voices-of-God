import Link from "next/link";
import { requestPasswordReset } from "@/app/actions";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  const sent = params.sent === "1";
  const expired = params.error === "expired";

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 font-display text-2xl font-semibold text-olive-deep">
        Voices of God
      </Link>
      <h1 className="font-display text-3xl font-semibold text-ink">Reset password</h1>
      <p className="mt-2 text-ink/70">
        Enter your email and we will send a reset link via Resend.
      </p>

      {sent ? (
        <p className="mt-8 rounded-lg bg-olive/10 px-4 py-3 text-sm text-olive-deep">
          If an account exists for that email, a reset link is on its way. Check your inbox
          (and spam).
        </p>
      ) : (
        <form action={requestPasswordReset} className="mt-8 space-y-5">
          {expired && (
            <p className="rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">
              That reset link expired. Request a new one below.
            </p>
          )}
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink/80">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 text-ink outline-none ring-olive/30 focus:ring-2"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-olive py-3 font-medium text-parchment transition hover:bg-olive-deep"
          >
            Send reset link
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-mist">
        <Link href="/login" className="font-medium text-olive underline-offset-2 hover:underline">
          Back to log in
        </Link>
      </p>
    </main>
  );
}
