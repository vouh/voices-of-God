import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, isAdminEmail } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { ensureProfile } from "@/app/actions";
import {
  dateOnlyString,
  isWithinProgramWindow,
  mondayOf,
  nairobiDateString,
  nairobiWeekday,
  programWeekNumber,
  toDateOnly,
} from "@/lib/dates";
import {
  CAT1_SLUG,
  CAT2_SLUG,
  ensureEnrollments,
  getMeetings,
  getReminderSettings,
  weekRangeLabel,
  weekStartDate,
} from "@/lib/schedule";

const DAY_MS = 86400000;

/**
 * Everything the member pages need, loaded once per request
 * (layout + page share it through React's cache).
 */
export const getMember = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/?modal=login");

  const profile = await ensureProfile();
  if (profile.is_disabled) {
    await supabase.auth.signOut();
    redirect("/?modal=login&error=disabled");
  }
  if (!profile.username) redirect("/onboarding");

  const settings = await getReminderSettings();
  await ensureEnrollments(user.id);

  const [enrollments, meetings] = await Promise.all([
    prisma.enrollment.findMany({
      where: { user_id: user.id, is_active: true },
      include: { program: { include: { tasks: { orderBy: { sort_order: "asc" } } } } },
      orderBy: { program: { sort_order: "asc" } },
    }),
    getMeetings(),
  ]);

  const today = nairobiDateString();
  const start = toDateOnly(settings.program_start);
  const end = toDateOnly(settings.program_end);
  const todayDate = toDateOnly(today);
  const totalDays = Math.round((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const dayNumber = Math.round((todayDate.getTime() - start.getTime()) / DAY_MS) + 1;

  const tracks = enrollments.map((e) => {
    const week = programWeekNumber(e.start_date);
    return {
      enrollment: e,
      program: e.program,
      week,
      /** Monday of the current program week (weeks run Mon → Sun). */
      weekStart: weekStartDate(e.start_date, week),
      weekRange: weekRangeLabel(e.start_date, week, end),
      rangeFor: (w: number) => weekRangeLabel(e.start_date, w, end),
    };
  });

  // This week's meetings with their real dates, dropping any outside the program window
  // (e.g. the short wrap-up week ends on a Wednesday).
  const cat2 = tracks.find((t) => t.program.slug === CAT2_SLUG) ?? null;
  const weekMonday = cat2?.weekStart ?? mondayOf(today);
  const currentWeek = cat2?.week ?? 1;
  const meetingsThisWeek = meetings
    .filter((mt) => mt.week_number == null || mt.week_number === currentWeek)
    .map((mt) => ({ ...mt, date: new Date(weekMonday.getTime() + (mt.day_of_week - 1) * DAY_MS) }))
    .filter((mt) => mt.date >= start && mt.date <= end);

  return {
    user,
    profile,
    isAdmin: isAdminEmail(user.email),
    settings,
    meetings: meetingsThisWeek,
    today,
    weekday: nairobiWeekday(),
    program: {
      start: dateOnlyString(settings.program_start),
      end: dateOnlyString(settings.program_end),
      open: isWithinProgramWindow(settings.program_start, settings.program_end),
      dayNumber,
      totalDays,
    },
    cat1: tracks.find((t) => t.program.slug === CAT1_SLUG) ?? null,
    cat2,
  };
});

export type Member = Awaited<ReturnType<typeof getMember>>;

/** For admin pages: stops before any data is loaded unless the viewer is an admin. */
export async function requireAdminPage() {
  const member = await getMember();
  if (!member.isAdmin) redirect("/dashboard");
  return member;
}
