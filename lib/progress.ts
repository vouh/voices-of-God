import type { Program, Task } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PROGRESS_RESET_AT } from "@/lib/today";
import { PROGRAM_WEEKS, nairobiDateString, nairobiWeekday, programWeekNumber, toDateOnly } from "@/lib/dates";
import { CAT1_SLUG, CAT2_SLUG, DAY_NAMES, weekRangeLabel, weekStartDate } from "@/lib/schedule";
import type { Member } from "@/lib/member";

const DAY_MS = 86400000;

/**
 * done      — answered Yes (every occurrence, for daily habits)
 * not_done  — answered No, or the time passed without a Yes
 * partial   — daily habit done on some days but not all
 * open      — can still be answered (today, or this week for weekly items)
 * upcoming  — not due yet
 */
export type ActivityStatus = "done" | "not_done" | "partial" | "open" | "upcoming";

export type ActivityProgress = {
  id: string;
  title: string;
  description: string | null;
  /** "Every day", a weekday, "Group session" or null */
  detail: string | null;
  kind: string;
  done: number;
  total: number;
  /** occurrences due up to today */
  due: number;
  pct: number;
  status: ActivityStatus;
};

export type WeekProgress = {
  week: number;
  range: string;
  items: ActivityProgress[];
  done: number;
  total: number;
  due: number;
  pct: number;
};

export type TrackProgress = {
  programId: string;
  slug: string;
  weeks: WeekProgress[];
  done: number;
  total: number;
  due: number;
  /** % of the whole journey */
  pct: number;
  /** % of what was due up to today */
  pctSoFar: number;
};

const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);
const iso = (d: Date) => d.toISOString().slice(0, 10);

type TrackInput = { enrollmentStart: Date; program: Program & { tasks: Task[] } };
type Window = { start: Date | string; end: Date | string };

/**
 * Every activity is 0% until answered Yes, then 100%. Daily habits count once per day;
 * weekly activities and group sessions count once per week.
 */
export async function trackProgress(userId: string, window: Window, track: TrackInput): Promise<TrackProgress> {
  const start = toDateOnly(window.start);
  const end = toDateOnly(window.end);
  const today = toDateOnly(nairobiDateString());
  const tasks = track.program.tasks.filter((t) => t.is_active);

  const completions = await prisma.completion.findMany({
    where: { user_id: userId, task_id: { in: tasks.map((t) => t.id) }, for_date: { gte: start, lte: end }, status: { not: "missed" }, answered_at: { gte: PROGRESS_RESET_AT } },
    select: { task_id: true, for_date: true, status: true },
  });
  const byDay = new Map<string, string>(); // task|date -> status
  const byWeek = new Map<string, string>(); // task|w -> status (Yes wins)
  for (const c of completions) {
    byDay.set(`${c.task_id}|${iso(c.for_date)}`, c.status);
    const key = `${c.task_id}|w${programWeekNumber(track.enrollmentStart, c.for_date)}`;
    if (byWeek.get(key) !== "done") byWeek.set(key, c.status);
  }

  const weeks: WeekProgress[] = [];
  for (let week = 1; week <= PROGRAM_WEEKS; week++) {
    const monday = weekStartDate(track.enrollmentStart, week);
    const days: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday.getTime() + i * DAY_MS);
      if (d >= start && d <= end) days.push(d);
    }
    if (days.length === 0) continue;
    const weekStarted = days[0] <= today;

    const items: ActivityProgress[] = [];
    for (const t of tasks) {
      const base = { id: t.id, title: t.title, description: t.description, kind: t.kind };
      if (t.kind === "daily") {
        if (t.week_number != null && t.week_number !== week) continue;
        const dueDays = days.filter((d) => d <= today);
        const done = days.filter((d) => byDay.get(`${t.id}|${iso(d)}`) === "done").length;
        const todayOpen = dueDays.some((d) => d.getTime() === today.getTime()) && !byDay.has(`${t.id}|${iso(today)}`);
        const status: ActivityStatus =
          done === days.length
            ? "done"
            : dueDays.length === 0
              ? "upcoming"
              : todayOpen
                ? "open"
                : done > 0
                  ? "partial"
                  : "not_done";
        items.push({ ...base, detail: "Every day", done, total: days.length, due: dueDays.length, pct: pct(done, days.length), status });
        continue;
      }
      if (t.week_number !== week) continue;

      let detail: string | null = t.kind === "group" ? "Group session" : null;
      let dueDate = days[0];
      let lastDate = days[days.length - 1];
      if (t.day_of_week != null) {
        const date = days.find((d) => nairobiWeekday(d) === t.day_of_week);
        if (!date) continue; // that weekday falls outside the programme window
        detail = DAY_NAMES[t.day_of_week];
        dueDate = date;
        lastDate = date;
      }
      const answer = t.day_of_week != null ? byDay.get(`${t.id}|${iso(dueDate)}`) : byWeek.get(`${t.id}|w${week}`);
      const done = answer === "done" ? 1 : 0;
      const status: ActivityStatus =
        done
          ? "done"
          : answer === "skipped"
            ? "not_done"
            : dueDate > today
              ? "upcoming"
              : lastDate >= today
                ? "open"
                : "not_done";
      items.push({ ...base, detail, done, total: 1, due: dueDate <= today ? 1 : 0, pct: done * 100, status });
    }

    const done = items.reduce((s, i) => s + i.done, 0);
    const total = items.reduce((s, i) => s + i.total, 0);
    const due = weekStarted ? items.reduce((s, i) => s + i.due, 0) : 0;
    weeks.push({
      week,
      range: weekRangeLabel(track.enrollmentStart, week, end),
      items,
      done,
      total,
      due,
      pct: pct(done, total),
    });
  }

  const done = weeks.reduce((s, w) => s + w.done, 0);
  const total = weeks.reduce((s, w) => s + w.total, 0);
  const due = weeks.reduce((s, w) => s + w.due, 0);
  return {
    programId: track.program.id,
    slug: track.program.slug,
    weeks,
    done,
    total,
    due,
    pct: pct(done, total),
    pctSoFar: pct(done, due),
  };
}

function combine(cat1: TrackProgress | null, cat2: TrackProgress | null) {
  const done = (cat1?.done ?? 0) + (cat2?.done ?? 0);
  const total = (cat1?.total ?? 0) + (cat2?.total ?? 0);
  const due = (cat1?.due ?? 0) + (cat2?.due ?? 0);
  return { cat1, cat2, overall: { done, total, due, pct: pct(done, total), pctSoFar: pct(done, due) } };
}

/** Progress for the signed-in member. */
export async function memberProgress(member: Member) {
  const window = { start: member.program.start, end: member.program.end };
  const [cat1, cat2] = await Promise.all([
    member.cat1
      ? trackProgress(member.user.id, window, { enrollmentStart: member.cat1.enrollment.start_date, program: member.cat1.program })
      : null,
    member.cat2
      ? trackProgress(member.user.id, window, { enrollmentStart: member.cat2.enrollment.start_date, program: member.cat2.program })
      : null,
  ]);
  return combine(cat1, cat2);
}

/** Progress for any user (admin views). */
export async function userProgress(
  userId: string,
  window: Window,
  enrollments: { start_date: Date; program: Program & { tasks: Task[] } }[]
) {
  const e1 = enrollments.find((e) => e.program.slug === CAT1_SLUG);
  const e2 = enrollments.find((e) => e.program.slug === CAT2_SLUG);
  const [cat1, cat2] = await Promise.all([
    e1 ? trackProgress(userId, window, { enrollmentStart: e1.start_date, program: e1.program }) : null,
    e2 ? trackProgress(userId, window, { enrollmentStart: e2.start_date, program: e2.program }) : null,
  ]);
  return combine(cat1, cat2);
}

export type UserProgress = Awaited<ReturnType<typeof userProgress>>;
