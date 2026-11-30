import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const ADMIN_SEED_EMAIL = "peterkelvinkibiru1532@gmail.com";
const ADMIN_TEMP_PASSWORD = "VoicesTemp!2026";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Missing Supabase env");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const prisma = new PrismaClient();

  const { data: listed, error: listErr } = await supabase.auth.admin.listUsers({
    perPage: 200,
  });
  if (listErr) throw new Error(listErr.message);

  const existing = listed.users.find(
    (u) => u.email?.toLowerCase() === ADMIN_SEED_EMAIL.toLowerCase()
  );
  let userId = existing?.id;

  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: ADMIN_SEED_EMAIL,
      password: ADMIN_TEMP_PASSWORD,
      email_confirm: true,
      user_metadata: { must_change_password: true },
    });
    if (error) throw new Error(`createUser: ${error.message}`);
    userId = data.user.id;
    console.log("Created admin", userId);
  } else {
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      password: ADMIN_TEMP_PASSWORD,
      email_confirm: true,
      user_metadata: { must_change_password: true },
    });
    if (error) throw new Error(`updateUser: ${error.message}`);
    console.log("Updated admin password", userId);
  }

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
    `Admin ready: ${ADMIN_SEED_EMAIL} / ${ADMIN_TEMP_PASSWORD} (change on login)`
  );
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
