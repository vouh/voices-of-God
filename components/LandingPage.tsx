"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthForm } from "@/components/AuthForm";
import { Modal } from "@/components/Modal";
import { PasswordForm } from "@/components/PasswordForm";
import {
  changePassword,
  requestPasswordReset,
  updatePasswordFromReset,
} from "@/app/actions";

export type LandingModal =
  | "login"
  | "signup"
  | "forgot"
  | "reset"
  | "change-password"
  | "about"
  | null;

type Props = {
  initialModal?: LandingModal;
  forceChangePassword?: boolean;
  forgotSent?: boolean;
  resetExpired?: boolean;
};

export function LandingPage({
  initialModal = null,
  forceChangePassword = false,
  forgotSent = false,
  resetExpired = false,
}: Props) {
  const router = useRouter();
  const [modal, setModal] = useState<LandingModal>(
    forceChangePassword ? "change-password" : initialModal
  );
  const [sent, setSent] = useState(forgotSent);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  // Password-reset links that carry the session after "#" (only the browser can see it):
  // store the session, clean the address bar, and open "Set a new password".
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (!hash.toString()) return;
    const clean = (q: string) => window.history.replaceState(null, "", `/${q}`);

    if (hash.get("error_code") || hash.get("error")) {
      clean("?modal=forgot&error=expired");
      setModal("forgot");
      return;
    }
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (hash.get("type") === "recovery" && access_token && refresh_token) {
      createClient()
        .auth.setSession({ access_token, refresh_token })
        .then(({ error }) => {
          if (error) {
            clean("?modal=forgot&error=expired");
            setModal("forgot");
          } else {
            clean("?modal=reset");
            setModal("reset");
          }
        });
    }
  }, []);

  const open = useCallback(
    (next: LandingModal) => {
      if (forceChangePassword && next !== "change-password") return;
      setModal(next);
      setSent(false);
      const params = new URLSearchParams();
      if (next) params.set("modal", next);
      const q = params.toString();
      router.replace(q ? `/?${q}` : "/", { scroll: false });
    },
    [forceChangePassword, router]
  );

  const close = useCallback(() => {
    if (forceChangePassword) return;
    open(null);
  }, [forceChangePassword, open]);

  return (
    <main className="relative min-h-screen text-white">
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-cross.jpg"
          alt="Wooden cross on a hill at sunset"
          className="h-full w-full object-cover object-[50%_45%]"
        />
        <div className="absolute inset-0 bg-sidebar/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-sidebar/80 via-sidebar/20 to-sidebar/45" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
          <p className="font-display text-2xl font-semibold tracking-wide text-white drop-shadow">
            Voices of God
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => open("about")}
              className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/10"
            >
              Who we are
            </button>
            <button
              type="button"
              onClick={() => open("login")}
              className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/10"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => open("signup")}
              className="rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-white transition hover:brightness-105"
            >
              Join
            </button>
          </div>
        </header>

        <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <p className="animate-fade-up text-sm font-medium uppercase tracking-[0.22em] text-sunny drop-shadow">
            A ministry of presence
          </p>
          <h1 className="animate-fade-up-delay mt-4 max-w-2xl font-display text-5xl font-semibold leading-[1.05] text-white drop-shadow-lg sm:text-6xl md:text-7xl">
            Voices of God
          </h1>
          <p className="animate-fade-up-delay-2 mt-5 max-w-lg text-lg leading-relaxed text-white/90 drop-shadow">
            We walk with people through prayer, Scripture, and gentle daily habits —
            so faith grows quietly, week by week.
          </p>
          <div className="animate-fade-up-delay-2 mt-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => open("signup")}
              className="rounded-lg bg-coral px-6 py-3 text-base font-semibold text-white transition hover:brightness-105"
            >
              Begin the journey
            </button>
            <button
              type="button"
              onClick={() => open("login")}
              className="rounded-lg border border-white/40 bg-white/10 px-6 py-3 text-base font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => open("about")}
              className="rounded-lg px-6 py-3 text-base font-medium text-white/90 underline-offset-4 hover:underline"
            >
              Who we are
            </button>
          </div>
        </section>

        <footer className="pb-6 text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/50">
            This website is powered by
          </p>
          <a
            href="https://spectretechltd.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-block text-xs font-semibold uppercase tracking-[0.14em] text-sunny transition hover:text-gold-soft"
          >
            Spectre Tech Limited <span aria-hidden="true">↗</span>
          </a>
        </footer>
      </div>

      {ready && (
      <>
      <Modal
        open={modal === "about"}
        title="Who we are"
        description="Voices of God is a simple spiritual companion for real life."
        onClose={close}
      >
        <div className="space-y-4 text-sm leading-relaxed text-navy/80">
          <p>
            We help people build a rhythm of prayer, Bible reading, worship, and
            weekly growth — without guilt, noise, or complicated apps.
          </p>
          <p>
            Category 1 nurtures personal spiritual habits. Category 2 lays foundations
            for building the Voices of God ministry together.
          </p>
          <p>
            Gentle email reminders keep you on track. Miss a day? Come back the next.
            Consistency over perfection.
          </p>
          <button
            type="button"
            onClick={() => open("signup")}
            className="mt-2 w-full rounded-lg bg-lagoon py-3 font-medium text-white hover:brightness-105"
          >
            Create an account
          </button>
        </div>
      </Modal>

      <Modal
        open={modal === "login"}
        title="Welcome back"
        description="Log in to continue your four-week journey."
        onClose={close}
      >
        <AuthForm
          mode="login"
          onSwitch={(m) => open(m)}
        />
      </Modal>

      <Modal
        open={modal === "signup"}
        title="Create account"
        description="Start your journey with Voices of God."
        onClose={close}
      >
        <AuthForm
          mode="signup"
          onSwitch={(m) => open(m)}
        />
      </Modal>

      <Modal
        open={modal === "forgot"}
        title="Reset password"
        description="We will email you a reset link via Resend."
        onClose={close}
      >
        {sent ? (
          <p className="rounded-lg bg-lagoon-soft px-4 py-3 text-sm text-lagoon">
            If an account exists for that email, a reset link is on its way. Check your
            inbox (and spam).
          </p>
        ) : (
          <ForgotForm
            resetExpired={resetExpired}
            onBack={() => open("login")}
            onSent={() => setSent(true)}
          />
        )}
      </Modal>

      <Modal
        open={modal === "reset"}
        title="Set a new password"
        description="At least 8 characters, including at least 1 capital letter, at least 1 number and at least 1 special character (e.g. ! @ # ?)."
        onClose={close}
      >
        <PasswordForm action={updatePasswordFromReset} submitLabel="Update password" />
      </Modal>

      <Modal
        open={modal === "change-password"}
        title="Choose a stronger password"
        onClose={forceChangePassword ? undefined : close}
        locked={forceChangePassword}
      >
        <PasswordForm action={changePassword} submitLabel="Save new password" />
      </Modal>
      </>
      )}
    </main>
  );
}

function ForgotForm({
  resetExpired,
  onBack,
  onSent,
}: {
  resetExpired: boolean;
  onBack: () => void;
  onSent: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        const formData = new FormData(e.currentTarget);
        startTransition(async () => {
          try {
            const result = await requestPasswordReset(formData);
            if (result?.error) {
              setError(result.error);
              return;
            }
            onSent();
          } catch (err) {
            const digest =
              err && typeof err === "object" && "digest" in err
                ? String((err as { digest?: string }).digest)
                : "";
            if (digest.startsWith("NEXT_REDIRECT")) {
              onSent();
              window.location.assign("/?modal=forgot&sent=1");
              return;
            }
            setError(err instanceof Error ? err.message : "Something went wrong");
          }
        });
      }}
    >
      {resetExpired && (
        <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          That reset link expired. Request a new one below.
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium text-navy/80">
          Email
        </label>
        <input
          id="forgot-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="w-full rounded-lg border border-sand bg-white px-4 py-3 text-navy outline-none ring-lagoon/30 focus:ring-2"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-lagoon py-3 font-medium text-white hover:brightness-105 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send reset link"}
      </button>
      <p className="text-center text-sm text-muted">
        <button
          type="button"
          onClick={onBack}
          className="font-medium text-lagoon underline-offset-2 hover:underline"
        >
          Back to log in
        </button>
      </p>
    </form>
  );
}
