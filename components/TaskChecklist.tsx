"use client";

import { useState, useTransition } from "react";
import { answerTask } from "@/app/actions";
import type { TodayItem } from "@/lib/today";

const ACCENT = {
  coral: {
    check: "bg-[#FF8A71] border-[#FF8A71]",
    ring: "border-[#FF8A71]/40",
    yes: "bg-[#FF8A71] hover:brightness-105",
  },
  lagoon: {
    check: "bg-[#26C2A3] border-[#26C2A3]",
    ring: "border-[#26C2A3]/40",
    yes: "bg-[#26C2A3] hover:brightness-105",
  },
  sunny: {
    check: "bg-[#F9C87C] border-[#F9C87C]",
    ring: "border-[#F9C87C]/50",
    yes: "bg-[#F9C87C] text-[#603f10] hover:brightness-105",
  },
  ocean: {
    check: "bg-[#00B5AD] border-[#00B5AD]",
    ring: "border-[#00B5AD]/40",
    yes: "bg-[#00B5AD] hover:brightness-105",
  },
} as const;

/**
 * Today's activities with Done / Not yet. An answer is final: once given, the row is locked
 * and shows "Done" or "Not done".
 */
export function TaskChecklist({
  tasks,
  accent = "lagoon",
  emptyText = "Nothing scheduled here today.",
}: {
  tasks: TodayItem[];
  accent?: keyof typeof ACCENT;
  emptyText?: string;
}) {
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const a = ACCENT[accent];

  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-navy/15 px-4 py-8 text-center text-sm text-muted">
        {emptyText}
      </p>
    );
  }

  function answer(id: string, status: "done" | "missed") {
    setError(null);
    setBusyId(id);
    start(async () => {
      const res = await answerTask(id, status);
      if (res.error) setError(res.error);
      setBusyId(null);
    });
  }

  return (
    <>
      {error && (
        <p className="mb-3 rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}
      <ul className="divide-y divide-navy/5">
        {tasks.map((task) => {
          const done = task.status === "done";
          const missed = task.status === "missed";
          const answered = done || missed;
          return (
            <li key={task.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  done ? `${a.check} text-white` : missed ? "border-navy/20 bg-navy/10 text-muted" : a.ring
                }`}
                aria-hidden
              >
                {done && (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3.2}>
                    <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {missed && <span className="text-xs font-bold">–</span>}
              </span>

              <div className="min-w-0 flex-1">
                <p className={`font-semibold leading-snug ${answered ? "text-muted" : "text-navy"}`}>{task.title}</p>
                {task.description && !answered && (
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{task.description}</p>
                )}
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-medium text-muted">
                  {task.scheduled_time && <span className="rounded-md bg-canvas px-1.5 py-0.5">{task.scheduled_time}</span>}
                  {task.duration_min ? <span className="rounded-md bg-canvas px-1.5 py-0.5">{task.duration_min} min</span> : null}
                  {task.kind === "group" && <span className="rounded-md bg-canvas px-1.5 py-0.5">Group</span>}
                  {task.scope === "week" && <span className="rounded-md bg-canvas px-1.5 py-0.5">This week</span>}
                </div>
              </div>

              {answered ? (
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    done ? "bg-lagoon-soft text-lagoon" : "bg-navy/10 text-muted"
                  }`}
                >
                  {done ? "Done ✓" : "Not done"}
                </span>
              ) : (
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => answer(task.id, "done")}
                    className={`min-h-[40px] rounded-xl px-3.5 text-sm font-semibold text-white transition disabled:opacity-40 ${a.yes}`}
                  >
                    {busyId === task.id ? "…" : "Done"}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => answer(task.id, "missed")}
                    className="min-h-[40px] rounded-xl border border-navy/15 px-3 text-sm font-semibold text-muted transition hover:bg-canvas disabled:opacity-40"
                  >
                    Not yet
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
