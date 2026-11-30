import type { PrismaClient } from "@prisma/client";
import { PLAN, type PlanActivity } from "../lib/plan-content";

/**
 * Makes the tasks in the database match lib/plan-content.ts (the PDFs).
 * - Existing tasks are matched by title or alias and updated in place, so answers are kept.
 * - Missing activities are created.
 * - Tasks that are no longer in the plan are switched off (never deleted).
 */
export async function syncPlan(prisma: PrismaClient) {
  for (const cat of PLAN) {
    const program = await prisma.program.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        title: cat.title,
        description: cat.description,
        sort_order: cat.slug === "category-1" ? 1 : 2,
      },
      update: { title: cat.title, description: cat.description },
    });

    const existing = await prisma.task.findMany({ where: { program_id: program.id } });
    const used = new Set<string>();
    let created = 0;
    let updated = 0;

    const groups: { week: number | null; activities: PlanActivity[] }[] = [
      { week: null, activities: cat.daily },
      ...cat.weeks.map((w) => ({ week: w.week, activities: w.activities })),
    ];

    for (const g of groups) {
      for (const [i, a] of g.activities.entries()) {
        const names = [a.title, ...(a.aliases ?? [])];
        const match = existing.find(
          (t) => !used.has(t.id) && t.week_number === g.week && names.includes(t.title)
        );
        const data = {
          program_id: program.id,
          week_number: g.week,
          day_of_week: a.day ?? null,
          title: a.title,
          description: a.description ?? null,
          duration_min: a.mins ?? null,
          scheduled_time: a.time ?? null,
          kind: a.kind,
          sort_order: a.kind === "daily" ? i + 1 : a.kind === "group" ? 20 + i : 10 + (a.day ?? i),
          is_active: true,
        };
        if (match) {
          used.add(match.id);
          await prisma.task.update({ where: { id: match.id }, data });
          updated++;
        } else {
          await prisma.task.create({ data: { ...data, remind_offsets: [30, 20, 5, 0] } });
          created++;
        }
      }
    }

    const retired = existing.filter((t) => !used.has(t.id) && t.is_active);
    if (retired.length) {
      await prisma.task.updateMany({
        where: { id: { in: retired.map((t) => t.id) } },
        data: { is_active: false },
      });
    }
    console.log(
      `${cat.slug}: ${updated} updated, ${created} added, ${retired.length} switched off` +
        (retired.length ? ` (${retired.map((t) => t.title).join("; ")})` : "")
    );
  }
}
