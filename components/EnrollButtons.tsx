"use client";

import { useTransition } from "react";
import { enrollInProgram } from "@/app/actions";

export function EnrollButtons({
  programs,
}: {
  programs: { id: string; title: string; description: string; enrolled: boolean }[];
}) {
  const [pending, start] = useTransition();

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {programs.map((p) => (
        <div key={p.id} className="rounded-xl border border-sand bg-white/70 p-5">
          <h3 className="font-display text-xl font-semibold text-ink">{p.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink/70">{p.description}</p>
          {p.enrolled ? (
            <p className="mt-4 text-sm font-medium text-olive">Enrolled</p>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => start(() => enrollInProgram(p.id))}
              className="mt-4 rounded-lg bg-olive px-4 py-2 text-sm font-medium text-parchment hover:bg-olive-deep disabled:opacity-60"
            >
              Join this track
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
