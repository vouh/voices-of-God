import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaClient, TaskKind } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

/** Temporary admin password — must be changed on first login. */
export const ADMIN_SEED_EMAIL = "peterkelvinkibiru1532@gmail.com";
export const ADMIN_TEMP_PASSWORD = "VoicesTemp!2026";

type SeedTask = {
  week_number?: number | null;
  day_of_week?: number | null;
  title: string;
  description?: string;
  duration_min?: number;
  scheduled_time?: string | null;
  kind: TaskKind;
  sort_order: number;
};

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
  const cat1 = await prisma.program.upsert({
    where: { slug: "category-1" },
    create: {
      slug: "category-1",
      title: "Category 1 · Personal Spiritual Growth",
      description:
        "Four weeks of short daily habits — prayer, Bible, worship — plus weekly activities.",
      sort_order: 1,
    },
    update: {},
  });

  const cat2 = await prisma.program.upsert({
    where: { slug: "category-2" },
    create: {
      slug: "category-2",
      title: "Category 2 · Building Voices of God",
      description:
        "Four-week ministry foundation: vision, leadership, programmes, and sustainability.",
      sort_order: 2,
    },
    update: {},
  });

  // Wipe existing seed tasks for a clean reseed of program content
  await prisma.task.deleteMany({
    where: { program_id: { in: [cat1.id, cat2.id] } },
  });

  const mandatory: SeedTask[] = [
    {
      title: "Morning prayer",
      description: "Thank God and commit your day to Him.",
      duration_min: 1,
      scheduled_time: "06:30",
      kind: "daily",
      sort_order: 1,
    },
    {
      title: "Bible reading",
      description: "Read at least one Bible passage or a few verses.",
      duration_min: 5,
      scheduled_time: "07:00",
      kind: "daily",
      sort_order: 2,
    },
    {
      title: "Worship",
      description: "Listen to at least one gospel or worship song.",
      duration_min: 3,
      scheduled_time: "12:00",
      kind: "daily",
      sort_order: 3,
    },
    {
      title: "Evening prayer",
      description: "Thank God for the day, pray about needs, commit tomorrow to Him.",
      duration_min: 3,
      scheduled_time: "20:00",
      kind: "daily",
      sort_order: 4,
    },
  ];

  const weekActivities: Record<number, { day: number; title: string; mins: number }[]> = {
    1: [
      { day: 1, title: "Read a Bible passage about knowing God", mins: 5 },
      { day: 2, title: "Listen to a short Christian teaching or sermon", mins: 10 },
      { day: 3, title: "Practise personal prayer and gratitude", mins: 5 },
      { day: 4, title: "Learn and memorise one Bible verse", mins: 5 },
      { day: 5, title: "Listen to worship music and reflect", mins: 5 },
      { day: 6, title: "Read about a biblical character and their faith", mins: 10 },
      { day: 7, title: "Reflect on the week's spiritual lessons", mins: 5 },
    ],
    2: [
      { day: 1, title: "Study a teaching of Jesus from the Bible", mins: 5 },
      { day: 2, title: "Watch a short Christian teaching", mins: 10 },
      { day: 3, title: "Study a woman or man in the Bible", mins: 10 },
      { day: 4, title: "Learn about faith, salvation or grace", mins: 5 },
      { day: 5, title: "Listen to a Christian podcast or testimony", mins: 10 },
      { day: 6, title: "Watch a short Christian documentary segment", mins: 15 },
      { day: 7, title: "Write down one thing learned about Christianity", mins: 5 },
    ],
    3: [
      { day: 1, title: "Read about the Holy Spirit", mins: 5 },
      { day: 2, title: "Learn about one fruit of the Spirit", mins: 5 },
      { day: 3, title: "Practise gratitude and personal reflection", mins: 5 },
      { day: 4, title: "Study a Bible verse about worship", mins: 5 },
      { day: 5, title: "Do one act of kindness or encouragement", mins: 5 },
      { day: 6, title: "Listen to a Christian testimony or teaching", mins: 10 },
      { day: 7, title: "Reflect on your behaviour and spiritual growth", mins: 5 },
    ],
    4: [
      { day: 1, title: "Read and reflect on a Bible passage independently", mins: 5 },
      { day: 2, title: "Explain a Bible verse or belief in your own words", mins: 5 },
      { day: 3, title: "Share a personal testimony with someone", mins: 5 },
      { day: 4, title: "Participate in a short Bible quiz or challenge", mins: 10 },
      { day: 5, title: "Pray for another person", mins: 3 },
      { day: 6, title: "Watch a Christian movie, documentary or testimony", mins: 15 },
      { day: 7, title: "Review the four weeks and set spiritual goals", mins: 10 },
    ],
  };

  const groupByWeek: Record<number, string[]> = {
    1: [
      "Group · Bible Learning: Knowing God",
      "Group · Christian Conversations: Sharing faith",
    ],
    2: [
      "Group · Bible Learning: Faith, salvation, grace",
      "Group · Christian Conversations: Questions & testimonies",
    ],
    3: [
      "Group · Bible Learning: Holy Spirit & character",
      "Group · Christian Conversations: Living out values",
    ],
    4: [
      "Group · Bible Learning: Spiritual maturity & sharing faith",
      "Group · Christian Conversations: Lessons & next steps",
    ],
  };

  for (const t of mandatory) {
    await prisma.task.create({
      data: {
        program_id: cat1.id,
        week_number: null,
        day_of_week: null,
        title: t.title,
        description: t.description,
        duration_min: t.duration_min,
        scheduled_time: t.scheduled_time,
        kind: t.kind,
        sort_order: t.sort_order,
        remind_offsets: [30, 20, 5, 0],
      },
    });
  }

  for (const [weekStr, days] of Object.entries(weekActivities)) {
    const week = Number(weekStr);
    for (const d of days) {
      await prisma.task.create({
        data: {
          program_id: cat1.id,
          week_number: week,
          day_of_week: d.day,
          title: d.title,
          duration_min: d.mins,
          scheduled_time: "18:00",
          kind: "weekly",
          sort_order: 10 + d.day,
          remind_offsets: [30, 20, 5, 0],
        },
      });
    }
    for (const [i, title] of (groupByWeek[week] ?? []).entries()) {
      await prisma.task.create({
        data: {
          program_id: cat1.id,
          week_number: week,
          day_of_week: null,
          title,
          duration_min: 30,
          scheduled_time: null,
          kind: "group",
          sort_order: 20 + i,
          remind_offsets: [30, 20, 5, 0],
        },
      });
    }
  }

  const cat2Weeks: { week: number; title: string; items: string[] }[] = [
    {
      week: 1,
      title: "Vision, identity and purpose",
      items: [
        "Define vision, mission and purpose",
        "Identify problems the ministry seeks to address",
        "Identify target audience and spiritual needs",
        "Establish core values and principles",
        "Develop identity: name, logo, colours, slogan",
        "Group session · Vision and identity",
      ],
    },
    {
      week: 2,
      title: "Leadership and structure",
      items: [
        "Identify founders and responsibilities",
        "Establish leadership positions",
        "Develop organisational structure",
        "Define membership and participation guidelines",
        "Establish rules, policies and expectations",
        "Group session · Leadership and structure",
      ],
    },
    {
      week: 3,
      title: "Programmes and presence",
      items: [
        "Plan activities, programmes and events",
        "Shape communication and digital presence",
        "Draft marketing and awareness ideas",
        "Plan content creation and media",
        "Identify partnerships and networking",
        "Group session · Programmes and presence",
      ],
    },
    {
      week: 4,
      title: "Operations and future growth",
      items: [
        "Establish admin and operational procedures",
        "Develop financial and resource guidelines",
        "Set monitoring and evaluation habits",
        "Discuss growth, expansion and training",
        "Establish long-term sustainability plans",
        "Group session · Operations and future growth",
      ],
    },
  ];

  for (const block of cat2Weeks) {
    for (const [i, title] of block.items.entries()) {
      const isGroup = title.startsWith("Group");
      await prisma.task.create({
        data: {
          program_id: cat2.id,
          week_number: block.week,
          day_of_week: null,
          title,
          description: `Week ${block.week}: ${block.title}`,
          scheduled_time: isGroup ? null : "10:00",
          kind: isGroup ? "group" : "weekly",
          sort_order: i + 1,
          remind_offsets: [30, 20, 5, 0],
        },
      });
    }
  }

  console.log("Seeded Category 1 and Category 2 programs + tasks.");

  await seedAdminUser();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
