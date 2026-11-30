import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendReminderEmail } from "@/lib/email/resend";
import {
  nairobiDateString,
  nairobiNow,
  nairobiWeekday,
  parseHHMM,
  programWeekNumber,
} from "@/lib/dates";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

/** Default nudge time for tasks without scheduled_time (Nairobi). */
const DEFAULT_NUDGE = "09:00";

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = nairobiNow();
  const today = nairobiDateString();
  const weekday = nairobiWeekday();
  const minutesNow = now.getUTCHours() * 60 + now.getUTCMinutes();

  const enrollments = await prisma.enrollment.findMany({
    where: { is_active: true },
    include: {
      user: true,
      program: true,
    },
  });

  let sent = 0;
  let skipped = 0;

  for (const enr of enrollments) {
    if (!enr.user.email || !enr.user.username) {
      skipped++;
      continue;
    }

    const week = programWeekNumber(enr.start_date);
    const tasks = await prisma.task.findMany({
      where: {
        program_id: enr.program_id,
        is_active: true,
        OR: [
          { kind: "daily", week_number: null },
          { kind: "daily", week_number: week },
          {
            kind: "weekly",
            week_number: week,
            OR: [{ day_of_week: null }, { day_of_week: weekday }],
          },
          {
            kind: "group",
            week_number: week,
            OR: [{ day_of_week: null }, { day_of_week: weekday }],
          },
        ],
      },
    });

    for (const task of tasks) {
      const alreadyDone = await prisma.completion.findUnique({
        where: {
          user_id_task_id_for_date: {
            user_id: enr.user_id,
            task_id: task.id,
            for_date: new Date(today),
          },
        },
      });
      if (alreadyDone?.status === "done") continue;

      const timeStr = task.scheduled_time || DEFAULT_NUDGE;
      const parsed = parseHHMM(timeStr);
      if (!parsed) continue;
      const taskMinutes = parsed.hours * 60 + parsed.minutes;
      const offsets = task.remind_offsets.length ? task.remind_offsets : [30, 20, 5, 0];

      for (const offset of offsets) {
        const fireAt = taskMinutes - offset;
        // Fire within a 2-minute window (cron every minute)
        if (minutesNow < fireAt || minutesNow > fireAt + 1) continue;

        const existing = await prisma.reminderLog.findUnique({
          where: {
            user_id_task_id_for_date_offset_minutes: {
              user_id: enr.user_id,
              task_id: task.id,
              for_date: new Date(today),
              offset_minutes: offset,
            },
          },
        });
        if (existing) continue;

        const whenLabel =
          offset === 0
            ? `now (${timeStr} Nairobi)`
            : `at ${timeStr} Nairobi`;

        const result = await sendReminderEmail({
          to: enr.user.email,
          username: enr.user.username,
          taskTitle: task.title,
          taskDescription: task.description,
          whenLabel,
          offsetMinutes: offset,
        });

        if (result.ok) {
          await prisma.reminderLog.create({
            data: {
              user_id: enr.user_id,
              task_id: task.id,
              for_date: new Date(today),
              offset_minutes: offset,
            },
          });
          sent++;
        }
      }
    }
  }

  return NextResponse.json({ ok: true, sent, skipped, date: today });
}
