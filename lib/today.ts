import type { CompletionStatus, Program, Task } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isWithinProgramWindow,
  nairobiDateString,
  nairobiWeekday,
  programWeekNumber,
  toDateOnly,
} from "@/lib/dates";
import { CAT1_SLUG, CAT2_SLUG, getReminderSettings, tasksForDay, weekStartDate } from "@/lib/schedule";

/**
 * One-off restart: the system had issues on Monday 30 Nov 2026 (day one), so everyone's
 * progress was reset to 0 — answers saved before PROGRESS_RESET_AT are ignored everywhere.
 * On login, members are first asked "Did you do this on Monday?" (Yes / No) for all of
 * Monday's activities, until CATCH_UP_CLOSES_AT (12 hours). After that only each day's
 * own activities show. No other past day is ever re-opened.
 */
export const CATCH_UP_DATE = "2026-11-30";
/** Tue 1 Dec 17:30 Nairobi. */
export const PROGRESS_RESET_AT = new Date("2026-12-01T14:30:00Z");
/** Wed 2 Dec 05:45 Nairobi. */
export const CATCH_UP_CLOSES_AT = new Date("2026-12-02T02:45:00Z");

export type TodayItem = {
  id: string;
  title: string;
  description: string | null;
  duration_min: number | null;
  scheduled_time: string | null;
  kind: string;
  category: 1 | 2;
  /** "day" = answer for today only; "week" = one answer for the whole week */
  scope: "day" | "week";
  status: CompletionStatus | null;
  /** "Tell us about it" text saved with the answer (verse, song, …). */
  note: string | null;
  /** True for the 30 Nov catch-up questions (Yes / No instead of Done). */
  catchUp?: boolean;
};

type TrackLike = { enrollment: { start_date: Date }; program: Program & { tasks: Task[] } };

/**
 * Activities open for answering today.
 * - Mandatory dailies: every day; gone after midnight; tracked across the whole journey.
 * - Category 1 day activity: only that weekday; gone when the day ends.
 * - Online sessions (Cat1 Fri/Sat, Cat2 Sun by default): only on their meeting day.
 * - Category 2 week checkpoints: open all week (no weekday).
 * Old "Not yet" (missed) answers are ignored, so those activities are open again.
 */
export type TodayBundle = {
  /** Every-day Category 1 habits (morning prayer, Bible, worship, evening prayer). */
  mandatory: TodayItem[];
  /** Category 1 additional activity for this weekday only. */
  cat1Day: TodayItem[];
  /** Online group sessions due today (Category 1 and/or 2). */
  sessions: TodayItem[];
  /** Other Category 1 items due today (day activity + sessions) — legacy aggregate. */
  cat1Weekly: TodayItem[];
  /** Full Category 1 list (mandatory + weekly) — kept for callers that need everything. */
  cat1: TodayItem[];
  /** Category 2 week checkpoints (not the Sunday session). */
  cat2: TodayItem[];
  /** 30 Nov day activities to answer Yes / No (empty outside the catch-up window). */
  catchUp: TodayItem[];
  /** Everything still unanswered — catch-up first, then today. */
  pending: TodayItem[];
};

/** Answers that count; "missed" (old Not yet) is deliberately left out. */
const ANSWERED: CompletionStatus[] = ["done", "skipped"];

type Track = readonly [TrackLike | null, 1 | 2];

function toItem(t: Task, category: 1 | 2, scope: TodayItem["scope"]): TodayItem {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    duration_min: t.duration_min,
    scheduled_time: t.scheduled_time,
    kind: t.kind,
    category,
    scope,
    status: null,
    note: null,
  };
}

const scopeOf = (t: Task): TodayItem["scope"] => (t.kind === "daily" || t.day_of_week != null ? "day" : "week");

/** Tasks due on one date: day-scoped items on their weekday; week-scoped all week. */
function tasksOn(track: TrackLike, category: 1 | 2, date: Date) {
  const week = programWeekNumber(track.enrollment.start_date, date);
  const day = nairobiWeekday(date);
  const tasks =
    category === 1
      ? tasksForDay(track.program.tasks, week, day)
      : track.program.tasks.filter(
          (t) => t.is_active && t.week_number === week && (t.day_of_week == null || t.day_of_week === day)
        );
  return { tasks, weekStart: weekStartDate(track.enrollment.start_date, week) };
}

export async function todayItems(
  userId: string,
  tracks: { cat1: TrackLike | null; cat2: TrackLike | null },
  window: { start: Date | string; end: Date | string }
): Promise<TodayBundle> {
  const empty: TodayBundle = {
    mandatory: [],
    cat1Day: [],
    sessions: [],
    cat1Weekly: [],
    cat1: [],
    cat2: [],
    catchUp: [],
    pending: [],
  };
  if (!isWithinProgramWindow(window.start, window.end)) return empty;

  const todayStr = nairobiDateString();
  const today = toDateOnly(todayStr);
  const both: Track[] = [
    [tracks.cat1, 1],
    [tracks.cat2, 2],
  ];

  const parts = both
    .filter(([track]) => track)
    .map(([track, category]) => ({ category, ...tasksOn(track!, category, today) }));

  // Catch-up: only the day-scoped items of 30 Nov (its week checkpoints are still open this week).
  const catchUpDate = toDateOnly(CATCH_UP_DATE);
  // Fixed one-off date — shown even if the programme start was moved after 30 Nov.
  const catchUpOpen = todayStr > CATCH_UP_DATE && Date.now() < CATCH_UP_CLOSES_AT.getTime();
  const catchUpTasks = catchUpOpen
    ? both
        .filter(([track]) => track)
        .flatMap(([track, category]) =>
          tasksOn(track!, category, catchUpDate)
            .tasks.filter((t) => scopeOf(t) === "day")
            .map((t) => ({ t, category }))
        )
    : [];

  const all = parts.flatMap((p) => p.tasks.map((t) => ({ t, p })));
  if (all.length === 0 && catchUpTasks.length === 0) return empty;

  const earliest = [catchUpOpen ? catchUpDate : today, ...parts.map((p) => p.weekStart)].reduce((min, d) =>
    d < min ? d : min
  );
  const completions = await prisma.completion.findMany({
    where: {
      user_id: userId,
      task_id: { in: [...all.map((x) => x.t.id), ...catchUpTasks.map((x) => x.t.id)] },
      for_date: { gte: earliest, lte: today },
      status: { in: ANSWERED },
      answered_at: { gte: PROGRESS_RESET_AT },
    },
    orderBy: { answered_at: "asc" },
  });
  const withAnswer = (item: TodayItem, match: (d: Date) => boolean): TodayItem => {
    const c = completions.find((c) => c.task_id === item.id && match(c.for_date));
    return c ? { ...item, status: c.status, note: c.note } : item;
  };

  const items = all.map(({ t, p }) => {
    const scope = scopeOf(t);
    return withAnswer(toItem(t, p.category, scope), (d) =>
      scope === "day" ? d.getTime() === today.getTime() : d >= p.weekStart
    );
  });
  const catchUp = catchUpTasks.map(({ t, category }) => ({
    ...withAnswer(toItem(t, category, "day"), (d) => d.getTime() === catchUpDate.getTime()),
    catchUp: true,
  }));

  const order = (a: TodayItem, b: TodayItem) =>
    (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99");
  const cat1 = items.filter((i) => i.category === 1).sort(order);
  const mandatory = cat1.filter((i) => i.kind === "daily");
  const cat1Day = cat1.filter((i) => i.kind === "weekly");
  const sessions = items.filter((i) => i.kind === "group").sort(order);
  const cat1Weekly = [...cat1Day, ...sessions.filter((s) => s.category === 1)];
  const cat2 = items.filter((i) => i.category === 2 && i.kind !== "group").sort(order);
  catchUp.sort((a, b) => a.category - b.category || order(a, b));
  const pending = [...catchUp, ...mandatory, ...cat1Day, ...sessions, ...cat2].filter((i) => i.status == null);

  return {
    mandatory,
    cat1Day,
    sessions,
    cat1Weekly,
    cat1,
    cat2,
    catchUp,
    pending,
  };
}

/** Loads a user's tracks + programme window, for server actions and redirects. */
export async function loadUserToday(userId: string) {
  const settings = await getReminderSettings();
  const enrollments = await prisma.enrollment.findMany({
    where: { user_id: userId, is_active: true },
    include: { program: { include: { tasks: true } } },
  });
  const cat1 = enrollments.find((e) => e.program.slug === CAT1_SLUG);
  const cat2 = enrollments.find((e) => e.program.slug === CAT2_SLUG);
  return todayItems(
    userId,
    {
      cat1: cat1 ? { enrollment: cat1, program: cat1.program } : null,
      cat2: cat2 ? { enrollment: cat2, program: cat2.program } : null,
    },
    { start: settings.program_start, end: settings.program_end }
  );
}
