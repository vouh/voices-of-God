import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";
import { syncPlan } from "./plan-sync";

const prisma = new PrismaClient();

/** Temporary admin password — must be changed on first login. */
export const ADMIN_SEED_EMAIL = "peterkelvinkibiru1532@gmail.com";
export const ADMIN_TEMP_PASSWORD = "VoicesTemp!2026";

async function seedAdminUser() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.warn("Skipping admin auth seed — Supabase service role not configured.");
    return;
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: listed } = await supabase.auth.admin.listUsers({ perPage: 200 });
  const existing = listed?.users?.find(
    (u) => u.email?.toLowerCase() === ADMIN_SEED_EMAIL.toLowerCase()
  );

  let userId = existing?.id;

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (!userId) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: ADMIN_SEED_EMAIL,
          password: ADMIN_TEMP_PASSWORD,
          email_confirm: true,
          user_metadata: { must_change_password: true },
        });
        if (error) throw new Error(error.message);
        userId = data.user.id;
        console.log(`Created admin auth user ${ADMIN_SEED_EMAIL}`);
      } else {
        const { error } = await supabase.auth.admin.updateUserById(userId, {
          password: ADMIN_TEMP_PASSWORD,
          email_confirm: true,
          user_metadata: { must_change_password: true },
        });
        if (error) throw new Error(error.message);
        console.log(`Reset temporary password for admin ${ADMIN_SEED_EMAIL}`);
      }
      break;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (attempt === maxAttempts) {
        throw new Error(`Admin auth seed failed after ${maxAttempts} tries: ${msg}`);
      }
      console.warn(`Admin auth attempt ${attempt} failed (${msg}); retrying…`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }

  if (!userId) throw new Error("Admin auth seed produced no user id");

  await prisma.profile.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: ADMIN_SEED_EMAIL,
      username: "Peter",
      must_change_password: true,
    },
    update: {
      email: ADMIN_SEED_EMAIL,
      must_change_password: true,
    },
  });

  console.log(
    `Admin ready. Log in with ${ADMIN_SEED_EMAIL} / ${ADMIN_TEMP_PASSWORD} then set a stronger password.`
  );
}

async function main() {
  // Programmes + every activity from the PDFs (lib/plan-content.ts). Keeps existing answers.
  await syncPlan(prisma);

  // Reminder times + weekly meetings (defaults; admin can change them in /admin).
  await prisma.reminderSettings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });
  if ((await prisma.meeting.count()) === 0) {
    await prisma.meeting.createMany({
      data: [5, 6, 7].map((day, i) => ({
        title: "Weekly session",
        day_of_week: day,
        start_time: "21:00",
        end_time: "21:30",
        sort_order: i + 1,
      })),
    });
  }
  console.log("Seeded reminder settings and Fri/Sat/Sun 21:00–21:30 meetings.");

  await seedAdminUser();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
