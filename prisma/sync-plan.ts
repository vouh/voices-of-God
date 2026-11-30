import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient } from "@prisma/client";
import { syncPlan } from "./plan-sync";

/**
 * Safe to re-run (npm run db:sync-plan):
 *  - makes the activities match the PDFs (lib/plan-content.ts) without losing answers
 *  - adds the final wrap-up meeting (Wed 30 Dec 21:00–21:30) if missing
 *  - sets the programme window to Mon 2026-11-30 → Wed 2026-12-30
 */
const prisma = new PrismaClient();
const WRAP_UP_WEEK = 5;

async function main() {
  await syncPlan(prisma);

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
