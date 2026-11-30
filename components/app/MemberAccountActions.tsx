"use client";

import { useState, useTransition } from "react";
import { adminDeleteMember, adminSetMemberDisabled } from "@/app/actions";

/** Admin controls on a member's page: disable / enable, and delete (with a confirm step). */
export function MemberAccountActions({
  memberId,
  name,
  disabled,
  protectedReason,
}: {
  memberId: string;
  name: string;
  disabled: boolean;
  /** Set when this account can't be changed (yourself or another admin). */
  protectedReason?: string;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (protectedReason) {
    return <p className="text-sm text-muted">{protectedReason}</p>;
  }

  function run(fn: () => Promise<{ error?: string } | void>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (res && res.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas p-4">
        <div className="min-w-0">
          <p className="font-semibold text-navy">{disabled ? "Account disabled" : "Disable account"}</p>
          <p className="text-sm text-muted">
            {disabled
              ? `${name} can't log in and gets no reminders. Their progress is kept.`
              : `Blocks login and stops reminders. Progress is kept and you can enable it again.`}
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => adminSetMemberDisabled(memberId, !disabled))}
          className={`min-h-[40px] rounded-xl px-4 text-sm font-bold transition disabled:opacity-50 ${
            disabled ? "bg-lagoon text-white hover:bg-lagoon/90" : "bg-sunny text-[#3d2c00] hover:brightness-105"
          }`}
        >
          {pending ? "Saving…" : disabled ? "Enable account" : "Disable account"}
        </button>
      </div>

      <div className="rounded-xl border border-coral/30 p-4">
        <p className="font-semibold text-navy">Delete account</p>
        <p className="text-sm text-muted">
          Permanently removes {name}&rsquo;s login, answers and progress. This can&rsquo;t be undone.
        </p>
        {confirmDelete ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-coral">Delete {name} permanently?</span>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => adminDeleteMember(memberId))}
              className="min-h-[40px] rounded-xl bg-coral px-4 text-sm font-bold text-white hover:bg-coral/90 disabled:opacity-50"
            >
              {pending ? "Deleting…" : "Yes, delete"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmDelete(false)}
              className="min-h-[40px] rounded-xl border border-navy/15 px-4 text-sm font-semibold text-muted hover:bg-canvas"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-3 min-h-[40px] rounded-xl border border-coral/40 px-4 text-sm font-bold text-coral hover:bg-coral-soft"
          >
            Delete account
          </button>
        )}
      </div>
    </div>
  );
}
