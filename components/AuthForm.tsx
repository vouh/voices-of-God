"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({ email, password });
        if (err) throw err;
        if (data.session) {
          router.push("/onboarding");
          router.refresh();
          return;
        }
        setMessage("Check your email to confirm your account, then log in.");
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        router.push("/auth/post-login");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-md space-y-5">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink/80">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 text-ink outline-none ring-olive/30 focus:ring-2"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink/80">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 text-ink outline-none ring-olive/30 focus:ring-2"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg bg-olive/10 px-3 py-2 text-sm text-olive-deep">{message}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-olive py-3 font-medium text-parchment transition hover:bg-olive-deep disabled:opacity-60"
      >
        {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
      </button>

      {mode === "login" && (
        <p className="text-center text-sm text-mist">
          <Link
            href="/forgot-password"
            className="font-medium text-olive underline-offset-2 hover:underline"
          >
            Forgot password?
          </Link>
        </p>
      )}

      <p className="text-center text-sm text-mist">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-olive underline-offset-2 hover:underline">
              Log in
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/signup" className="font-medium text-olive underline-offset-2 hover:underline">
              Create account
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
