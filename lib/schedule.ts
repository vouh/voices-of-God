import type { Prisma, Program, Task } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PROGRAM_WEEKS, mondayOf, parseHHMM } from "@/lib/dates";

export const DAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const DAY_SHORT = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const CAT1_SLUG = "category-1";
export const CAT2_SLUG = "category-2";

/** Online sessions: Cat1 Bible Learning (Fri), Cat1 Conversations (Sat), Cat2 (Sun). Admin can retarget days. */
export const DEFAULT_MEETINGS = [
  {
    title: "Category 1 · Bible Learning",
    day_of_week: 5,
    start_time: "21:00",
    end_time: "21:30",
    sort_order: 1,
  },
  {
    title: "Category 1 · Christian Conversations",
    day_of_week: 6,
    start_time: "21:00",
    end_time: "21:30",
    sort_order: 2,
  },
  {
    title: "Category 2 · Group session",
    day_of_week: 7,
    start_time: "21:00",
    end_time: "21:30",
    sort_order: 3,
  },
];

/** Default cohort window (Nov has 30 days — not 31). */
export const DEFAULT_PROGRAM_START = "2026-11-30";
export const DEFAULT_PROGRAM_END = "2026-12-30";

/** Reminder settings row; created with defaults (and default meetings) on first use. */
export async function getReminderSettings() {
  const existing = await prisma.reminderSettings.findUnique({ where: { id: "default" } });
  if (existing) {
    if ((await prisma.meeting.count()) === 0) {
      await prisma.meeting.createMany({ data: DEFAULT_MEETINGS });
    }
    return existing;
  }

  const settings = await prisma.reminderSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      program_start: new Date(DEFAULT_PROGRAM_START),
      program_end: new Date(DEFAULT_PROGRAM_END),
    },
    update: {},
  });
  if ((await prisma.meeting.count()) === 0) {
    await prisma.meeting.createMany({ data: DEFAULT_MEETINGS });
  }
  return settings;
}

export async function getMeetings() {
  return prisma.meeting.findMany({
    where: { is_active: true },
    orderBy: [{ day_of_week: "asc" }, { start_time: "asc" }, { sort_order: "asc" }],
  });
}

/** Every member is in both tracks — no "join a track" step. */
export async function ensureEnrollments(userId: string) {
  const settings = await getReminderSettings();
  const programs = await prisma.program.findMany({ select: { id: true } });
  const startDate = settings.program_start;
  for (const p of programs) {
    await prisma.enrollment.upsert({
      where: { user_id_program_id: { user_id: userId, program_id: p.id } },
      create: {
        user_id: userId,
        program_id: p.id,
        start_date: startDate,
        is_active: true,
      },
      // Keep everyone on the shared cohort start when settings change later via admin.
      update: { is_active: true, start_date: startDate },
    });
  }
}

/** Tasks that apply on one day of a given program week. */
export function todayTaskWhere(programId: string, week: number, weekday: number): Prisma.TaskWhereInput {
  return {
    program_id: programId,
    is_active: true,
    OR: [
      { kind: "daily", week_number: null },
      { kind: "daily", week_number: week },
      { kind: "weekly", week_number: week, OR: [{ day_of_week: null }, { day_of_week: weekday }] },
      { kind: "group", week_number: week, OR: [{ day_of_week: null }, { day_of_week: weekday }] },
    ],
  };
}

/** In-memory version of todayTaskWhere, for already-loaded tasks. */
export function tasksForDay<T extends Task>(tasks: T[], week: number, weekday: number): T[] {
  return tasks.filter(
    (t) =>
      t.is_active &&
      ((t.kind === "daily" && (t.week_number == null || t.week_number === week)) ||
        (t.kind !== "daily" &&
          t.week_number === week &&
          (t.day_of_week == null || t.day_of_week === weekday)))
  );
}

/** First day (YYYY-MM-DD) of the user's program week. */
export function weekStartDate(enrollmentStart: Date, week: number): Date {
  return new Date(mondayOf(enrollmentStart).getTime() + (week - 1) * 7 * 86400000);
}

/** "Mon 30 Nov – Sun 6 Dec" for a program week; the last week stops at `programEnd`. */
export function weekRangeLabel(enrollmentStart: Date, week: number, programEnd?: Date): string {
  const mon = weekStartDate(enrollmentStart, week);
  const fullSun = new Date(mon.getTime() + 6 * 86400000);
  const sun = programEnd && programEnd < fullSun ? programEnd : fullSun;
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return `${fmt(mon)} – ${fmt(sun)}`;
}

export type WeekPlan = {
  week: number;
  theme: string | null;
  items: { title: string; detail: string | null }[];
};

/** Week-by-week overview (4 teaching weeks + wrap-up) for a program. */
export function buildWeekPlans(program: Program, tasks: Task[]): { everyDay: Task[]; weeks: WeekPlan[] } {
  const everyDay = tasks.filter((t) => t.week_number == null && t.is_active);
  const weeks: WeekPlan[] = Array.from({ length: PROGRAM_WEEKS }, (_, i) => i + 1).map((week) => {
    const inWeek = tasks
      .filter((t) => t.week_number === week && t.is_active)
      .sort((a, b) => (a.day_of_week ?? 0) - (b.day_of_week ?? 0) || a.sort_order - b.sort_order);
    const themeTask = inWeek.find((t) => t.description?.startsWith(`Week ${week}:`));
    return {
      week,
      theme: themeTask?.description?.replace(`Week ${week}:`, "").trim() ?? null,
      items: inWeek.map((t) => ({
        title: t.title,
        detail:
          t.day_of_week
            ? DAY_NAMES[t.day_of_week]
            : t.kind === "group"
              ? "Group session"
              : null,
      })),
    };
  });
  return { everyDay, weeks };
}

/** Parses "06:00, 12:00" into sorted unique HH:MM values; returns null if any is invalid. */
export function parseTimeList(raw: string): string[] | null {
  const parts = raw
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const p of parts) {
    const t = normalizeTime(p);
    if (!t) return null;
    if (!out.includes(t)) out.push(t);
  }
  return out.sort();
}

export function normalizeTime(raw: string): string | null {
  const parsed = parseHHMM(raw);
  if (!parsed) return null;
  return `${String(parsed.hours).padStart(2, "0")}:${String(parsed.minutes).padStart(2, "0")}`;
}

/** "18:00" → "6:00 pm" */
export function formatTime(hhmm: string): string {
  const parsed = parseHHMM(hhmm);
  if (!parsed) return hhmm;
  const suffix = parsed.hours < 12 ? "am" : "pm";
  const h = parsed.hours % 12 === 0 ? 12 : parsed.hours % 12;
  return `${h}:${String(parsed.minutes).padStart(2, "0")} ${suffix}`;
}
