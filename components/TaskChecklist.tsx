"use client";

import { useTransition } from "react";
import { answerTask } from "@/app/actions";
import type { CompletionStatus } from "@prisma/client";

export type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  duration_min: number | null;
  scheduled_time: string | null;
  kind: string;
  status: CompletionStatus | null;
};

export function TaskChecklist({ tasks }: { tasks: TaskRow[] }) {
  const [pending, start] = useTransition();

  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-sand bg-white/40 px-4 py-8 text-center text-mist">
        No tasks for today in this track yet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {tasks.map((task) => {
        const done = task.status === "done";
        const missed = task.status === "missed";
        return (
          <li
            key={task.id}
            className={`rounded-xl border bg-white/70 p-4 backdrop-blur transition ${
              done
                ? "border-olive/40 bg-olive/5"
                : missed
                  ? "border-rose/30 bg-rose/5"
                  : "border-sand"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{task.title}</p>
                {task.description && (
                  <p className="mt-1 text-sm leading-relaxed text-ink/65">{task.description}</p>
                )}
                <p className="mt-2 text-xs uppercase tracking-wide text-mist">
                  {task.kind}
                  {task.scheduled_time ? ` · ${task.scheduled_time}` : ""}
                  {task.duration_min ? ` · ${task.duration_min} min` : ""}
                  {done ? " · done" : missed ? " · missed" : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  disabled={pending || done}
                  onClick={() => start(() => answerTask(task.id, "done"))}
                  className="rounded-lg bg-olive px-3 py-1.5 text-sm font-medium text-parchment hover:bg-olive-deep disabled:opacity-50"
                >
                  Yes
                </button>
                <button
                  type="button"
                  disabled={pending || missed}
                  onClick={() => start(() => answerTask(task.id, "missed"))}
                  className="rounded-lg border border-rose/40 px-3 py-1.5 text-sm font-medium text-rose hover:bg-rose/10 disabled:opacity-50"
                >
                  No
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
