"use client";

import { useState, useTransition } from "react";
import { PasswordInput } from "@/components/PasswordInput";

type Props = {
  /** Returns { error } to show a message; redirects on success. */
  action: (formData: FormData) => Promise<{ error?: string } | void>;
  submitLabel: string;
};

export function PasswordForm({ action, submitLabel }: Props) {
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
            const res = await action(formData);
            if (res && res.error) setError(res.error);
          } catch (err) {
            const digest =
              err && typeof err === "object" && "digest" in err
                ? String((err as { digest?: string }).digest)
                : "";
            if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND")) {
              throw err;
            }
            setError("Something went wrong. Please try again.");
          }
        });
      }}
    >
      <PasswordInput
        id="password"
        name="password"
        label="New password"
        required
        minLength={8}
        autoComplete="new-password"
      />
      <PasswordInput
        id="confirm"
        name="confirm"
        label="Confirm password"
        required
        minLength={8}
        autoComplete="new-password"
      />

      {error && (
        <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-lagoon py-3 font-medium text-white transition hover:brightness-105 disabled:opacity-60"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
