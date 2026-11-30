"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { answerTask } from "@/app/actions";
import type { TodayItem } from "@/lib/today";

type Answer = "done" | "missed" | "later";

/** A friendly emoji for each activity, picked from its title. */
function emojiFor(item: TodayItem): string {
  const t = item.title.toLowerCase();
  const rules: [RegExp, string][] = [
    [/evening prayer/, "🌙"],
    [/morning prayer/, "🌅"],
    [/holy spirit|fruit of the spirit/, "🕊️"],
    [/pray|prayer|gratitude/, "🙏"],
    [/worship|music|song/, "🎶"],
    [/bible|verse|passage|scripture|study|read/, "📖"],
    [/sermon|teaching|podcast|listen/, "🎧"],
    [/watch|movie|documentary|film/, "🎬"],
    [/kindness|encourag/, "💛"],
    [/testimony|share|explain/, "🗣️"],
    [/quiz|challenge/, "🧩"],
    [/reflect|write|goal|review|look back|commit/, "✍️"],
    [/vision|mission|purpose/, "🎯"],
    [/problem|audience|needs/, "🔎"],
    [/values|principles/, "💎"],
    [/identity|logo|brand|colour/, "🎨"],
    [/founder|leader|governance/, "🧭"],
    [/structure|department|operational|administrative|procedure/, "🏗️"],
    [/membership|participation/, "🙋"],
    [/rules|policies|accountability|conflict/, "📜"],
    [/communication|whatsapp|social|marketing|awareness/, "📣"],
    [/content|devotional|video|graphic/, "🎨"],
    [/outreach|workshop|conference|activities/, "🌍"],
    [/partner|churches|organisations/, "🤝"],
    [/financ|budget|contribution|donation|expense|resource/, "💰"],
    [/monitor|evaluat|feedback/, "📊"],
    [/growth|expansion|sustainab|volunteer/, "🌱"],
    [/launch/, "🚀"],
    [/90-day|roles/, "🗓️"],
  ];
  if (item.kind === "group") return "👥";
  for (const [re, e] of rules) if (re.test(t)) return e;
  return item.category === 1 ? "✨" : "🏛️";
}

const CHEERS = ["Amen! 🙌", "Well done! 🌟", "Beautiful! 💛", "Keep going! 🔥", "Praise God! 🎉"];

/**
 * Shown on every login while today's activities are unanswered: "Have you done this?"
 * Done / Not yet are saved (and final); Later isn't saved, so it's asked again next login;
 * Skip goes straight to the dashboard.
 */
export function CheckIn({ name, items: initialItems, dateLabel }: { name: string; items: TodayItem[]; dateLabel: string }) {
  // Freeze the list: the page refreshes after each answer and would otherwise shrink it.
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [error, setError] = useState<string | null>(null);
  const [reaction, setReaction] = useState<string | null>(null);
  const [greet, setGreet] = useState({ text: "Hello", emoji: "👋" });
  const [pending, start] = useTransition();

  useEffect(() => {
    const h = new Date().getHours();
    setGreet(
      h < 12 ? { text: "Good morning", emoji: "🌅" } : h < 17 ? { text: "Good afternoon", emoji: "☀️" } : { text: "Good evening", emoji: "🌙" }
    );
  }, []);

  const item = items[index];
  const finished = index >= items.length;
  const counts = Object.values(answers).reduce(
    (acc, a) => ({ ...acc, [a]: acc[a] + 1 }),
    { done: 0, missed: 0, later: 0 } as Record<Answer, number>
  );

  function next(a: Answer) {
    setAnswers((prev) => ({ ...prev, [item!.id]: a }));
    setReaction(
      a === "done"
        ? CHEERS[index % CHEERS.length]
        : a === "missed"
          ? "That's okay — tomorrow is a new day 🌱"
          : "No problem, we'll ask again next time ⏰"
    );
    setIndex((i) => i + 1);
  }

  function answer(a: Answer) {
    if (!item) return;
    setError(null);
    if (a === "later") return next("later");
    start(async () => {
      const res = await answerTask(item.id, a);
      if (res.error) setError(res.error);
      next(a);
    });
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon px-4 py-10">
      {/* playful background bubbles */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-sunny/30 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-coral/30 blur-2xl" aria-hidden />

      <div className="relative w-full max-w-md">
        <div className="mb-5 text-center text-white">
          <p className="text-sm font-medium text-white/85">
            {greet.emoji} {dateLabel}
          </p>
          <h1 className="mt-1 text-3xl font-bold">
            {greet.text}, {name}! <span className="inline-block origin-[70%_70%] animate-[wave_1.6s_ease-in-out_2]">👋</span>
          </h1>
          <p className="mt-1 text-white/90">
            {finished ? "That's everything for now — thank you!" : "Good to see you. Let's check in on today 💬"}
          </p>
        </div>

        <div className="rounded-[28px] bg-surface p-6 shadow-2xl sm:p-7">
          {reaction && !finished && (
            <p key={index} className="animate-fade-up mb-4 rounded-2xl bg-sunny-soft px-4 py-2 text-center text-sm font-bold text-sunny-ink">
              {reaction}
            </p>
          )}

          {!finished && item ? (
            <div key={item.id} className="animate-fade-up">
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    item.category === 1 ? "bg-coral-soft text-coral" : "bg-lagoon-soft text-lagoon"
                  }`}
                >
                  {item.category === 1 ? "🌿 Personal growth" : "🏛️ Building the ministry"}
                  {item.scope === "week" ? " · this week" : " · today"}
                </span>
                <span className="rounded-full bg-canvas px-2.5 py-1 text-xs font-bold text-muted">
                  {index + 1} / {items.length}
                </span>
              </div>

              <div className="mt-3 flex gap-1" aria-hidden>
                {items.map((it, i) => (
                  <span
                    key={it.id}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      i < index
                        ? answers[it.id] === "done"
                          ? "bg-lagoon"
                          : answers[it.id] === "missed"
                            ? "bg-coral"
                            : "bg-sunny"
                        : i === index
                          ? "bg-ocean"
                          : "bg-navy/10"
                    }`}
                  />
                ))}
              </div>

              <div className="mt-6 flex flex-col items-center text-center">
                <span
                  className={`flex h-24 w-24 items-center justify-center rounded-full text-5xl shadow-inner ${
                    item.category === 1 ? "bg-coral-soft" : "bg-lagoon-soft"
                  }`}
                  aria-hidden
                >
                  {emojiFor(item)}
                </span>
                <p className="mt-5 text-sm font-bold uppercase tracking-wider text-muted">Have you done this?</p>
                <h2 className="mt-1 text-2xl font-bold leading-snug text-navy">{item.title}</h2>
                {item.description && <p className="mt-2 text-sm leading-relaxed text-muted">{item.description}</p>}
                <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-xs font-semibold text-muted">
                  {item.scheduled_time && <span className="rounded-full bg-canvas px-2.5 py-1">⏰ {item.scheduled_time}</span>}
                  {item.duration_min ? <span className="rounded-full bg-canvas px-2.5 py-1">⏱️ {item.duration_min} min</span> : null}
                  {item.kind === "group" && <span className="rounded-full bg-canvas px-2.5 py-1">👥 Group session</span>}
                </div>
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
                  className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl bg-lagoon text-base font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-lagoon/90 active:translate-y-0 disabled:opacity-50"
                >
                  <span className="text-xl" aria-hidden>✅</span>
                  Done
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("missed")}
                  className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl bg-coral text-base font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-coral/90 active:translate-y-0 disabled:opacity-50"
                >
                  <span className="text-xl" aria-hidden>❌</span>
                  Not yet
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => answer("later")}
                  className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl bg-sunny text-base font-bold text-[#3d2c00] shadow-md transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 disabled:opacity-50"
                >
                  <span className="text-xl" aria-hidden>⏰</span>
                  Later
                </button>
              </div>

              <Link
                href="/dashboard"
                className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-navy/10 text-sm font-bold text-muted transition hover:bg-canvas"
              >
                ⏭️ Skip — go to my dashboard
              </Link>
              <p className="mt-3 text-center text-xs text-muted">
                Done and Not yet are saved for good. Later asks again next time you log in.
              </p>
            </div>
          ) : (
            <div className="animate-fade-up text-center">
              <div className="text-6xl" aria-hidden>
                🎉
              </div>
              <h2 className="mt-3 text-2xl font-bold text-navy">All caught up!</h2>
              <p className="mt-1 text-sm text-muted">Thank you for checking in. God bless your day 🙏</p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-sm">
                <div className="rounded-2xl bg-lagoon-soft p-3">
                  <p className="text-xl" aria-hidden>✅</p>
                  <p className="text-2xl font-bold text-lagoon">{counts.done}</p>
                  <p className="text-muted">Done</p>
                </div>
                <div className="rounded-2xl bg-coral-soft p-3">
                  <p className="text-xl" aria-hidden>❌</p>
                  <p className="text-2xl font-bold text-coral">{counts.missed}</p>
                  <p className="text-muted">Not yet</p>
                </div>
                <div className="rounded-2xl bg-sunny-soft p-3">
                  <p className="text-xl" aria-hidden>⏰</p>
                  <p className="text-2xl font-bold text-sunny-ink">{counts.later}</p>
                  <p className="text-muted">Later</p>
                </div>
              </div>
              <Link
                href="/dashboard"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-ocean py-3.5 font-bold text-white shadow-md hover:bg-ocean/90"
              >
                🏠 Go to my dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
