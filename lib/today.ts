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
};

type TrackLike = { enrollment: { start_date: Date }; program: Program & { tasks: Task[] } };

/**
 * Activities open for answering today. Once a day ends its day-activities are gone
 * (answered or not); weekly checkpoints and group sessions stay until answered that week.
 */
export type TodayBundle = {
  /** Every-day Category 1 habits (morning prayer, Bible, worship, evening prayer). */
  mandatory: TodayItem[];
  /** Other Category 1 items due today (weekly day activities + group sessions). */
  cat1Weekly: TodayItem[];
  /** Full Category 1 list (mandatory + weekly) — kept for callers that need everything. */
  cat1: TodayItem[];
  cat2: TodayItem[];
  pending: TodayItem[];
};

export async function todayItems(
  userId: string,
  tracks: { cat1: TrackLike | null; cat2: TrackLike | null },
  window: { start: Date | string; end: Date | string }
): Promise<TodayBundle> {
  const empty: TodayBundle = { mandatory: [], cat1Weekly: [], cat1: [], cat2: [], pending: [] };
  if (!isWithinProgramWindow(window.start, window.end)) return empty;

  const today = toDateOnly(nairobiDateString());
  const weekday = nairobiWeekday();

  const build = (track: TrackLike | null, category: 1 | 2) => {
    if (!track) return { tasks: [] as Task[], weekStart: today, category };
    const week = programWeekNumber(track.enrollment.start_date);
    const tasks =
      category === 1
        ? tasksForDay(track.program.tasks, week, weekday)
        : track.program.tasks.filter((t) => t.is_active && t.week_number === week);
    return { tasks, weekStart: weekStartDate(track.enrollment.start_date, week), category };
  };

  const parts = [build(tracks.cat1, 1), build(tracks.cat2, 2)];
  const all = parts.flatMap((p) => p.tasks.map((t) => ({ t, p })));
  if (all.length === 0) return empty;

  const earliest = parts.reduce((min, p) => (p.weekStart < min ? p.weekStart : min), today);
  const completions = await prisma.completion.findMany({
    where: { user_id: userId, task_id: { in: all.map((x) => x.t.id) }, for_date: { gte: earliest, lte: today } },
    orderBy: { answered_at: "asc" },
  });

  const items = all.map(({ t, p }): TodayItem => {
    const scope: TodayItem["scope"] = t.kind === "daily" || t.day_of_week != null ? "day" : "week";
    const answer = completions.find(
      (c) =>
        c.task_id === t.id &&
        (scope === "day" ? c.for_date.getTime() === today.getTime() : c.for_date >= p.weekStart)
    );
    return {
      id: t.id,
      title: t.title,
      description: t.description,
      duration_min: t.duration_min,
      scheduled_time: t.scheduled_time,
      kind: t.kind,
      category: p.category as 1 | 2,
      scope,
      status: answer?.status ?? null,
    };
  });

  const order = (a: TodayItem, b: TodayItem) =>
    (a.scheduled_time ?? "99").localeCompare(b.scheduled_time ?? "99");
  const cat1 = items.filter((i) => i.category === 1).sort(order);
  const mandatory = cat1.filter((i) => i.kind === "daily");
  const cat1Weekly = cat1.filter((i) => i.kind !== "daily");
  const cat2 = items.filter((i) => i.category === 2);
  return {
    mandatory,
    cat1Weekly,
    cat1,
    cat2,
    pending: [...mandatory, ...cat1Weekly, ...cat2].filter((i) => i.status == null),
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
