"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { signUpWithPassword } from "@/app/actions";
import type { LandingModal } from "@/components/LandingPage";
import { PasswordInput } from "@/components/PasswordInput";

type Mode = "login" | "signup";

type Props = {
  mode: Mode;
  onSwitch?: (modal: Extract<LandingModal, "login" | "signup" | "forgot">) => void;
};

export function AuthForm({ mode, onSwitch }: Props) {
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
        const result = await signUpWithPassword(email, password);
        if (result.error) throw new Error(result.error);
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        router.push("/auth/post-login");
        router.refresh();
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
        router.push("/auth/post-login");
        router.refresh();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(/banned/i.test(msg) ? "This account has been disabled. Please contact the admin." : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full space-y-5">
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-navy/80">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-sand bg-white px-4 py-3 text-navy outline-none ring-lagoon/30 focus:ring-2"
        />
      </div>
      <PasswordInput
        id="password"
        label="Password"
        required
        minLength={mode === "signup" ? 8 : 6}
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {mode === "signup" && (
        <p className="-mt-3 text-xs text-muted">
          At least 8 characters, 1 capital, 1 number, 1 special character.
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg bg-lagoon-soft px-3 py-2 text-sm text-lagoon">{message}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-lagoon py-3 font-medium text-white transition hover:brightness-105 disabled:opacity-60"
      >
        {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
      </button>

      {mode === "login" && (
        <p className="text-center text-sm text-muted">
          <button
            type="button"
            onClick={() => onSwitch?.("forgot")}
            className="font-medium text-lagoon underline-offset-2 hover:underline"
          >
            Forgot password?
          </button>
        </p>
      )}

      <p className="text-center text-sm text-muted">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => onSwitch?.("login")}
              className="font-medium text-lagoon underline-offset-2 hover:underline"
            >
              Log in
            </button>
          </>
        ) : (
          <>
            New here?{" "}
            <button
              type="button"
              onClick={() => onSwitch?.("signup")}
              className="font-medium text-lagoon underline-offset-2 hover:underline"
            >
              Create account
            </button>
          </>
        )}
      </p>
    </form>
  );
}
