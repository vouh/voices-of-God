"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { answerTask } from "@/app/actions";
import type { TodayItem } from "@/lib/today";

type Answer = "done" | "missed" | "later";

/**
 * One-by-one check-in shown after login: "Have you done this?" with Yes / No / Later.
 * Yes and No are saved (and final); Later is not saved, so it's asked again next login.
 */
export function CheckIn({ name, items: initialItems, dateLabel }: { name: string; items: TodayItem[]; dateLabel: string }) {
  // Freeze the list: the page refreshes after each answer and would otherwise shrink it.
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const item = items[index];
  const finished = index >= items.length;
  const counts = Object.values(answers).reduce(
    (acc, a) => ({ ...acc, [a]: acc[a] + 1 }),
    { done: 0, missed: 0, later: 0 } as Record<Answer, number>
  );

  function answer(a: Answer) {
    if (!item) return;
    setError(null);
    if (a === "later") {
      setAnswers((prev) => ({ ...prev, [item.id]: "later" }));
      setIndex((i) => i + 1);
      return;
    }
    start(async () => {
      const res = await answerTask(item.id, a);
      if (res.error) setError(res.error);
      setAnswers((prev) => ({ ...prev, [item.id]: a }));
      setIndex((i) => i + 1);
    });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 text-center text-white">
          <p className="text-sm font-medium text-white/85">{dateLabel}</p>
          <h1 className="mt-1 text-3xl font-bold">Hi {name}, good to see you!</h1>
          <p className="mt-1 text-white/90">
            {finished ? "That's everything for now." : "Let's quickly check in on today."}
          </p>
        </div>

        <div className="rounded-3xl bg-surface p-6 shadow-2xl sm:p-7">
          {!finished && item ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    item.category === 1 ? "bg-coral-soft text-coral" : "bg-lagoon-soft text-lagoon"
                  }`}
                >
                  {item.category === 1 ? "Category 1" : "Category 2"}
                  {item.scope === "week" ? " · this week" : " · today"}
                </span>
                <span className="text-xs font-semibold text-muted">
                  {index + 1} of {items.length}
                </span>
              </div>

              <div className="mt-3 flex gap-1" aria-hidden>
                {items.map((it, i) => (
                  <span
                    key={it.id}
                    className={`h-1.5 flex-1 rounded-full ${
                      i < index
                        ? answers[it.id] === "done"
                          ? "bg-lagoon"
                          : answers[it.id] === "missed"
                            ? "bg-coral"
                            : "bg-navy/25"
                        : i === index
                          ? "bg-ocean"
                          : "bg-navy/10"
                    }`}
                  />
                ))}
              </div>

              <p className="mt-6 text-sm font-semibold text-muted">Have you done this?</p>
              <h2 className="mt-1 text-2xl font-bold leading-snug text-navy">{item.title}</h2>
              {item.description && <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>}
              <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium text-muted">
                {item.scheduled_time && <span className="rounded-md bg-canvas px-2 py-1">{item.scheduled_time}</span>}
                {item.duration_min ? <span className="rounded-md bg-canvas px-2 py-1">{item.duration_min} min</span> : null}
                {item.kind === "group" && <span className="rounded-md bg-canvas px-2 py-1">Group session</span>}
              </div>

              {error && (
                <p className="mt-4 rounded-lg bg-coral-soft px-3 py-2 text-sm text-coral" role="alert">
                  {error}
                </p>
              )}

              <div className="mt-6 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("done")}
                  className="min-h-[52px] rounded-2xl bg-lagoon text-base font-bold text-white shadow-sm transition hover:bg-lagoon/90 disabled:opacity-50"
                >
                  Yes
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("missed")}
                  className="min-h-[52px] rounded-2xl bg-coral text-base font-bold text-white shadow-sm transition hover:bg-coral/90 disabled:opacity-50"
                >
                  No
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("later")}
                  className="min-h-[52px] rounded-2xl border-2 border-navy/15 text-base font-bold text-navy transition hover:bg-canvas disabled:opacity-50"
                >
                  Later
                </button>
              </div>
              <p className="mt-3 text-center text-xs text-muted">
                Yes and No are saved and can&rsquo;t be changed. Later asks you again next time.
              </p>
            </>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lagoon-soft text-2xl text-lagoon">
                ✓
              </div>
              <h2 className="mt-4 text-2xl font-bold text-navy">All caught up</h2>
              <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-xl bg-lagoon-soft p-3">
                  <p className="text-2xl font-bold text-lagoon">{counts.done}</p>
                  <p className="text-muted">Yes</p>
                </div>
                <div className="rounded-xl bg-coral-soft p-3">
                  <p className="text-2xl font-bold text-coral">{counts.missed}</p>
                  <p className="text-muted">No</p>
                </div>
                <div className="rounded-xl bg-canvas p-3">
                  <p className="text-2xl font-bold text-navy">{counts.later}</p>
                  <p className="text-muted">Later</p>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-ocean py-3.5 font-bold text-white shadow-sm hover:bg-ocean/90"
              >
                Go to my dashboard
              </Link>
            </div>
          )}
        </div>

        {!finished && (
          <p className="mt-5 text-center">
            <Link href="/dashboard" className="text-sm font-semibold text-white underline-offset-4 hover:underline">
              Skip for now — go to my dashboard →
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
