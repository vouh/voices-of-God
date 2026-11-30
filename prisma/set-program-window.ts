import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const start = new Date("2026-11-30");
  const end = new Date("2026-12-30"); // wrap-up week is short: Mon 28 – Wed 30 Dec

  const settings = await prisma.reminderSettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      program_start: start,
      program_end: end,
    },
    update: {
      program_start: start,
      program_end: end,
    },
  });

  const enrollments = await prisma.enrollment.updateMany({
    data: { start_date: start },
  });

  console.log(
    `Program window: ${settings.program_start.toISOString().slice(0, 10)} → ${settings.program_end.toISOString().slice(0, 10)}`
  );
  console.log(`Enrollments updated: ${enrollments.count}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
