"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { answerTask } from "@/app/actions";
import { faceFor, notePrompt } from "@/lib/faces";
import type { TodayItem } from "@/lib/today";

type Answer = "done" | "no" | "later";

const CHEERS = ["Amen! 🙌", "Well done! 😄", "Beautiful! 🥰", "Keep going! 😊", "Praise God! 🤩"];

/**
 * Shown on every login while activities are unanswered. Today's items: Done (saved) or
 * Later (not saved — asked again next login; gone when the day ends). The 30 Nov catch-up
 * asks "Had you completed this?" Yes / No. Skip goes straight to the dashboard.
 */
export function CheckIn({ name, items: initialItems, dateLabel }: { name: string; items: TodayItem[]; dateLabel: string }) {
  // Freeze the list: the page refreshes after each answer and would otherwise shrink it.
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reaction, setReaction] = useState<string | null>(null);
  const [greet, setGreet] = useState("Hello");
  const [pending, start] = useTransition();

  useEffect(() => {
    const h = new Date().getHours();
    setGreet(h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
  }, []);

  const item = items[index];
  const finished = index >= items.length;
  const counts = Object.values(answers).reduce(
    (acc, a) => ({ ...acc, [a]: acc[a] + 1 }),
    { done: 0, no: 0, later: 0 } as Record<Answer, number>
  );

  function next(a: Answer) {
    setAnswers((prev) => ({ ...prev, [item!.id]: a }));
    setReaction(
      a === "done" ? CHEERS[index % CHEERS.length] : a === "no" ? "Thanks for being honest 🙂" : "No problem, we'll ask again 😊"
    );
    setNote("");
    setIndex((i) => i + 1);
  }

  function answer(a: Answer) {
    if (!item) return;
    setError(null);
    if (a === "later") return next("later");
    start(async () => {
      const res = await answerTask(item.id, {
        note,
        catchUp: item.catchUp ? (a === "done" ? "yes" : "no") : undefined,
      });
      if (res.error) setError(res.error);
      else next(a);
    });
  }

  const btn =
    "flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl text-sm font-bold shadow-sm transition active:scale-[0.98] disabled:opacity-50";

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon px-4 py-6">
      <div className="w-full max-w-sm">
        <div className="mb-3 text-center text-white">
          <p className="text-xs font-medium text-white/85">{dateLabel}</p>
          <h1 className="mt-0.5 text-xl font-bold">
            {greet}, {name} 👋
          </h1>
        </div>

        <div className="rounded-2xl bg-surface p-4 shadow-xl">
          {!finished && item ? (
            <div key={item.id} className="animate-fade-up">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    item.catchUp
                      ? "bg-sunny-soft text-sunny-ink"
                      : item.category === 1
                        ? "bg-coral-soft text-coral"
                        : "bg-lagoon-soft text-lagoon"
                  }`}
                >
                  {item.catchUp
                    ? "Yesterday · Mon 30 Nov"
                    : `${item.category === 1 ? "Personal growth" : "Ministry"}${item.scope === "week" ? " · this week" : " · today"}`}
                </span>
                <span className="text-[11px] font-bold text-muted tabular-nums">
                  {index + 1} / {items.length}
                </span>
              </div>

              <div className="mt-2 flex gap-0.5" aria-hidden>
                {items.map((it, i) => (
                  <span
                    key={it.id}
                    className={`h-1 flex-1 rounded-full ${
                      i < index
                        ? answers[it.id] === "done"
                          ? "bg-lagoon"
                          : answers[it.id] === "no"
                            ? "bg-coral"
                            : "bg-sunny"
                        : i === index
                          ? "bg-ocean"
                          : "bg-navy/10"
                    }`}
                  />
                ))}
              </div>

              {reaction && (
                <p className="mt-2 text-center text-xs font-bold text-sunny-ink">{reaction}</p>
              )}

              <div className="mt-3 flex items-start gap-3">
                <span className="text-2xl leading-none" aria-hidden>
                  {faceFor(item)}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {item.catchUp ? "Did you do this on Monday (yesterday)?" : "Have you done this?"}
                  </p>
                  <h2 className="text-base font-bold leading-snug text-navy">{item.title}</h2>
                  {item.description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{item.description}</p>}
                </div>
              </div>

              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                placeholder={`${notePrompt(item.title)} (optional)`}
                aria-label={notePrompt(item.title)}
                className="mt-3 min-h-[40px] w-full rounded-lg border border-navy/10 bg-canvas px-3 text-sm text-navy placeholder:text-muted/70 focus:border-ocean focus:outline-none"
              />

              {error && (
                <p className="mt-2 rounded-lg bg-coral-soft px-3 py-2 text-xs text-coral" role="alert">
                  {error}
                </p>
              )}

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("done")}
                  className={`${btn} bg-lagoon text-white`}
                >
                  {pending ? "…" : item.catchUp ? "Yes 😊" : "Done 😊"}
                </button>
                {item.catchUp ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => answer("no")}
                    className={`${btn} border border-navy/15 bg-surface text-muted`}
                  >
                    No 😕
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => answer("later")}
                    className={`${btn} bg-sunny text-[#3d2c00]`}
                  >
                    Later 🙂
                  </button>
                )}
              </div>

              <Link
                href="/dashboard"
                className="mt-2 flex min-h-[40px] items-center justify-center text-xs font-bold text-muted hover:text-navy"
              >
                Skip — go to my dashboard
              </Link>
            </div>
          ) : (
            <div className="animate-fade-up text-center">
              <div className="text-3xl" aria-hidden>
                🥳
              </div>
              <h2 className="mt-1 text-lg font-bold text-navy">All caught up!</h2>
              <p className="text-xs text-muted">Thank you for checking in. God bless your day 😇</p>
              <div className="mt-3 flex justify-center gap-2 text-xs font-bold">
                <span className="rounded-full bg-lagoon-soft px-2.5 py-1 text-lagoon">{counts.done} done</span>
                {counts.no > 0 && <span className="rounded-full bg-coral-soft px-2.5 py-1 text-coral">{counts.no} no</span>}
                {counts.later > 0 && (
                  <span className="rounded-full bg-sunny-soft px-2.5 py-1 text-sunny-ink">{counts.later} later</span>
                )}
              </div>
              <Link
                href="/dashboard"
                className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-xl bg-ocean text-sm font-bold text-white shadow-sm hover:bg-ocean/90"
              >
                Go to my dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
