"use client";

import { useState, useTransition } from "react";
import { answerTask, saveTaskNote } from "@/app/actions";
import { faceFor, notePrompt } from "@/lib/faces";
import type { TodayItem } from "@/lib/today";

const ACCENT = {
  coral: "bg-[#FF8A71]",
  lagoon: "bg-[#26C2A3]",
  sunny: "bg-[#F9C87C] text-[#603f10]",
  ocean: "bg-[#00B5AD]",
} as const;

/** "Tell us about it" box under a done activity — e.g. which verse or which song. */
function NoteBox({ task }: { task: TodayItem }) {
  const [value, setValue] = useState(task.note ?? "");
  const [saved, setSaved] = useState(task.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = value.trim() !== saved;

  function save() {
    setError(null);
    start(async () => {
      const res = await saveTaskNote(task.id, value, !!task.catchUp);
      if (res.error) setError(res.error);
      else setSaved(value.trim());
    });
  }

  return (
    <div className="mt-1.5">
      <div className="flex gap-1.5">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && dirty && save()}
          maxLength={500}
          placeholder={notePrompt(task.title)}
          aria-label={`${task.title}: ${notePrompt(task.title)}`}
          className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-navy/10 bg-canvas px-2.5 text-sm text-navy placeholder:text-muted/70 focus:border-ocean focus:outline-none"
        />
        <button
          type="button"
          onClick={save}
          disabled={pending || !dirty}
          className="min-h-[36px] shrink-0 rounded-lg bg-navy/10 px-3 text-xs font-bold text-navy transition hover:bg-navy/15 disabled:opacity-40"
        >
          {pending ? "…" : saved && !dirty ? "Saved" : "Save"}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-coral" role="alert">{error}</p>}
    </div>
  );
}

/**
 * Activities with a single Done button (plus a "tell us about it" note once done).
 * Not done items simply disappear when the day ends. Catch-up items (30 Nov) ask
 * "Had you completed this?" with Yes / No instead.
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

  if (tasks.length === 0) {
    return <p className="py-3 text-center text-sm text-muted">{emptyText}</p>;
  }

  function answer(task: TodayItem, catchUp?: "yes" | "no") {
    setError(null);
    setBusyId(task.id);
    start(async () => {
      const res = await answerTask(task.id, { catchUp });
      if (res.error) setError(res.error);
      setBusyId(null);
    });
  }

  return (
    <>
      {error && (
        <p className="mb-2 rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
          {error}
        </p>
      )}
      <ul className="divide-y divide-navy/5">
        {tasks.map((task) => {
          const done = task.status === "done";
          const no = task.status === "skipped";
          const busy = busyId === task.id;
          return (
            <li key={task.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
              <span className="mt-0.5 text-lg leading-none" aria-hidden>
                {faceFor(task)}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold leading-snug ${done || no ? "text-muted" : "text-navy"}`}>
                      {task.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {[
                        task.scheduled_time,
                        task.duration_min ? `${task.duration_min} min` : null,
                        task.kind === "group" ? "Group" : null,
                        task.scope === "week" ? "This week" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  {done ? (
                    <span className="shrink-0 rounded-full bg-lagoon-soft px-2.5 py-1 text-xs font-bold text-lagoon">
                      {task.catchUp ? "Yes ✓" : "Done ✓"}
                    </span>
                  ) : no ? (
                    <span className="shrink-0 rounded-full bg-navy/10 px-2.5 py-1 text-xs font-bold text-muted">No</span>
                  ) : task.catchUp ? (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => answer(task, "yes")}
                        className="min-h-[36px] rounded-lg bg-lagoon px-3 text-xs font-bold text-white disabled:opacity-40"
                      >
                        {busy ? "…" : "Yes"}
                      </button>
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => answer(task, "no")}
                        className="min-h-[36px] rounded-lg border border-navy/15 px-3 text-xs font-bold text-muted disabled:opacity-40"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => answer(task)}
                      className={`min-h-[36px] shrink-0 rounded-lg px-3.5 text-xs font-bold text-white transition hover:brightness-105 disabled:opacity-40 ${ACCENT[accent]}`}
                    >
                      {busy ? "…" : "Done"}
                    </button>
                  )}
                </div>
                {done && <NoteBox task={task} />}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
