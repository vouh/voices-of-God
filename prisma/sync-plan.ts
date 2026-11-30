import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient } from "@prisma/client";
import { DEFAULT_MEETINGS } from "../lib/schedule";
import { syncPlan } from "./plan-sync";

/**
 * Safe to re-run (npm run db:sync-plan):
 *  - makes the activities match the PDFs (lib/plan-content.ts) without losing answers
 *  - ensures Fri/Sat/Sun online meeting rows (titles; days only if still the old default)
 *  - adds the final wrap-up meeting (Wed 21:00–21:30) if missing
 *  - sets the programme window to Mon 2026-11-30 → Wed 2026-12-30
 */
const prisma = new PrismaClient();
const WRAP_UP_WEEK = 5;

async function ensureDefaultMeetings() {
  for (const m of DEFAULT_MEETINGS) {
    const existing = await prisma.meeting.findFirst({
      where: { sort_order: m.sort_order, week_number: null },
    });
    if (!existing) {
      await prisma.meeting.create({ data: { ...m, week_number: null, is_active: true } });
      console.log(`Added meeting: ${m.title} (day ${m.day_of_week})`);
      continue;
    }
    // Rename leftover "Weekly session" rows and pin default days once.
    if (existing.title === "Weekly session") {
      await prisma.meeting.update({
        where: { id: existing.id },
        data: { title: m.title, day_of_week: m.day_of_week },
      });
      console.log(`Updated meeting slot ${m.sort_order}: ${m.title} → day ${m.day_of_week}`);
    }
  }

  const finalMeeting = await prisma.meeting.findFirst({ where: { week_number: WRAP_UP_WEEK } });
  if (!finalMeeting) {
    await prisma.meeting.create({
      data: {
        title: "Final wrap-up meeting",
        day_of_week: 3,
        week_number: WRAP_UP_WEEK,
        start_time: "21:00",
        end_time: "21:30",
        sort_order: 10,
      },
    });
    console.log("Added final wrap-up meeting: Wed 21:00–21:30 (wrap-up week only)");
  }
}

async function main() {
  await syncPlan(prisma);
  await ensureDefaultMeetings();

  const start = new Date("2026-11-30");
  const end = new Date("2026-12-30");
  const settings = await prisma.reminderSettings.upsert({
    where: { id: "default" },
    create: { id: "default", program_start: start, program_end: end },
    update: { program_end: end },
  });
  console.log(
    `Program window: ${settings.program_start.toISOString().slice(0, 10)} → ${settings.program_end.toISOString().slice(0, 10)}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
