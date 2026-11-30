"use client";

import { useState, useTransition } from "react";

type Props = {
  action: (formData: FormData) => Promise<void>;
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
            await action(formData);
          } catch (err) {
            const digest =
              err && typeof err === "object" && "digest" in err
                ? String((err as { digest?: string }).digest)
                : "";
            if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND")) {
              throw err;
            }
            setError(err instanceof Error ? err.message : "Something went wrong");
          }
        });
      }}
    >
      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink/80">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 text-ink outline-none ring-olive/30 focus:ring-2"
        />
      </div>
      <div>
        <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-ink/80">
          Confirm password
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={10}
          autoComplete="new-password"
          className="w-full rounded-lg border border-sand bg-white/80 px-4 py-3 text-ink outline-none ring-olive/30 focus:ring-2"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-rose/10 px-3 py-2 text-sm text-rose" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-olive py-3 font-medium text-parchment transition hover:bg-olive-deep disabled:opacity-60"
      >
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}
