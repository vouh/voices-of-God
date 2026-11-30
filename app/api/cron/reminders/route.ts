import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendDigestEmail, type DigestSection } from "@/lib/email/resend";
import {
  isWithinProgramWindow,
  nairobiDateString,
  nairobiNow,
  nairobiWeekday,
  parseHHMM,
  programWeekNumber,
} from "@/lib/dates";
import {
  CAT1_SLUG,
  CAT2_SLUG,
  DAY_NAMES,
  formatTime,
  getMeetings,
  getReminderSettings,
  todayTaskWhere,
  weekStartDate,
} from "@/lib/schedule";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * A slot fires once per user per day, any time within this many minutes after
 * its time — so a late or skipped cron tick still sends it.
 */
const SLOT_WINDOW_MIN = 15;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

function isDue(time: string, minutesNow: number) {
  const parsed = parseHHMM(time);
  if (!parsed) return false;
  const diff = minutesNow - (parsed.hours * 60 + parsed.minutes);
  return diff >= 0 && diff < SLOT_WINDOW_MIN;
}

/**
 * Runs every minute. At each reminder time (Africa/Nairobi) every member gets ONE
 * email combining whatever is due then:
 *  - Category 1 times: today's daily habits + today's weekly activity not yet done
 *  - Category 2 times: this week's checkpoints not yet done
 *  - Meeting reminder time: this week's meeting times and what they will discuss
 * Times are set in /admin and documented in docs/REMINDERS.md.
 */
export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getReminderSettings();
  const now = nairobiNow();
  const today = nairobiDateString();
  const todayDate = new Date(today);
  const weekday = nairobiWeekday();
  const minutesNow = now.getUTCHours() * 60 + now.getUTCMinutes();

  if (!isWithinProgramWindow(settings.program_start, settings.program_end)) {
    return NextResponse.json({
      ok: true,
      sent: 0,
      paused: true,
      date: today,
      window: { start: settings.program_start, end: settings.program_end },
    });
  }

  const cat1Slots = settings.cat1_times.filter((t) => isDue(t, minutesNow));
  const cat2Slots = settings.cat2_times.filter((t) => isDue(t, minutesNow));
  const meetingDue = isDue(settings.meeting_reminder_time, minutesNow);
  const slots = Array.from(
    new Set([...cat1Slots, ...cat2Slots, ...(meetingDue ? [settings.meeting_reminder_time] : [])])
  );
  if (slots.length === 0) {
    return NextResponse.json({ ok: true, sent: 0, date: today, due: [] });
  }

  const [programs, meetings, profiles] = await Promise.all([
    prisma.program.findMany(),
    getMeetings(),
    prisma.profile.findMany({
      where: { username: { not: null }, is_disabled: false },
      include: { enrollments: { where: { is_active: true } } },
    }),
  ]);
  const cat1 = programs.find((p) => p.slug === CAT1_SLUG);
  const cat2 = programs.find((p) => p.slug === CAT2_SLUG);

  let sent = 0;
  let failed = 0;

  for (const profile of profiles) {
    const cat1Enr = profile.enrollments.find((e) => e.program_id === cat1?.id);
    const cat2Enr = profile.enrollments.find((e) => e.program_id === cat2?.id);

    for (const slot of slots) {
      // Claim this slot first so overlapping runs can never send it twice.
      const claim = await prisma.digestLog.createMany({
        data: [{ user_id: profile.id, for_date: todayDate, slot }],
        skipDuplicates: true,
      });
      if (claim.count === 0) continue;

      const sections: DigestSection[] = [];

      if (cat1 && cat1Enr && settings.cat1_times.includes(slot)) {
        const week = programWeekNumber(cat1Enr.start_date);
        const tasks = await prisma.task.findMany({
          where: todayTaskWhere(cat1.id, week, weekday),
          orderBy: { sort_order: "asc" },
        });
        const done = await prisma.completion.findMany({
          where: { user_id: profile.id, for_date: todayDate, status: "done" },
          select: { task_id: true },
        });
        const doneIds = new Set(done.map((d) => d.task_id));
        const pending = tasks.filter((t) => !doneIds.has(t.id));
        if (pending.length) {
          sections.push({
            heading: `Category 1 · today (week ${week})`,
            items: pending.map((t) =>
              t.duration_min ? `${t.title} (${t.duration_min} min)` : t.title
            ),
          });
        }
      }

      if (cat2 && cat2Enr && settings.cat2_times.includes(slot)) {
        const week = programWeekNumber(cat2Enr.start_date);
        const tasks = await prisma.task.findMany({
          where: { program_id: cat2.id, week_number: week, is_active: true },
          orderBy: { sort_order: "asc" },
        });
        const done = await prisma.completion.findMany({
          where: {
            user_id: profile.id,
            status: "done",
            task_id: { in: tasks.map((t) => t.id) },
            for_date: { gte: weekStartDate(cat2Enr.start_date, week) },
          },
          select: { task_id: true },
        });
        const doneIds = new Set(done.map((d) => d.task_id));
        const pending = tasks.filter((t) => !doneIds.has(t.id));
        if (pending.length) {
          sections.push({
            heading: `Category 2 · week ${week} checkpoints`,
            items: pending.map((t) => t.title),
          });
        }
      }

      const meetingWeek = cat2Enr ? programWeekNumber(cat2Enr.start_date) : 1;
      const meetingMonday = cat2Enr ? weekStartDate(cat2Enr.start_date, meetingWeek) : null;
      const weekMeetings = meetingMonday
        ? meetings.filter((mt) => {
            if (mt.week_number != null && mt.week_number !== meetingWeek) return false;
            const d = new Date(meetingMonday.getTime() + (mt.day_of_week - 1) * 86400000);
            return d <= settings.program_end;
          })
        : [];
      if (cat2 && cat2Enr && meetingDue && slot === settings.meeting_reminder_time && weekMeetings.length) {
        const week = meetingWeek;
        const agenda = await prisma.task.findMany({
          where: { program_id: cat2.id, week_number: week, kind: "weekly", is_active: true },
          orderBy: { sort_order: "asc" },
          select: { title: true, description: true },
        });
        const theme = agenda[0]?.description?.replace(`Week ${week}:`, "").trim();
        sections.push({
          heading: "Meetings this week",
          intro: theme
            ? `We meet to discuss week ${week}: ${theme}${agenda.length ? ` — ${agenda.map((a) => a.title).join("; ")}` : ""}.`
            : undefined,
          items: weekMeetings.map(
            (m) =>
              `${DAY_NAMES[m.day_of_week]} ${formatTime(m.start_time)}–${formatTime(m.end_time)} · ${m.title}${
                m.day_of_week === weekday ? " (today)" : ""
              }`
          ),
        });
      }

      // Nothing pending at this slot — keep the claim so we don't re-check.
      if (sections.length === 0) continue;

      const result = await sendDigestEmail({
        to: profile.email,
        username: profile.username!,
        subject: `Your ${formatTime(slot)} reminder`,
        sections,
      });
      if (result.ok) {
        sent++;
      } else {
        // Release the claim so the next run (within the window) retries.
        await prisma.digestLog.deleteMany({
          where: { user_id: profile.id, for_date: todayDate, slot },
        });
        failed++;
      }
    }
  }

  return NextResponse.json({ ok: true, sent, failed, date: today, due: slots });
}
