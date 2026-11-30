import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, isAdminEmail } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { ensureProfile, signOut } from "@/app/actions";
import { nairobiDateString, nairobiWeekday, programWeekNumber } from "@/lib/dates";
import { TaskChecklist, type TaskRow } from "@/components/TaskChecklist";
import { EnrollButtons } from "@/components/EnrollButtons";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await ensureProfile();
  if (!profile.username) redirect("/onboarding");

  const today = nairobiDateString();
  const weekday = nairobiWeekday();
  const programs = await prisma.program.findMany({ orderBy: { sort_order: "asc" } });
  const enrollments = await prisma.enrollment.findMany({
    where: { user_id: user.id, is_active: true },
    include: { program: true },
  });

  const enrolledIds = new Set(enrollments.map((e) => e.program_id));

  const sections: {
    programTitle: string;
    week: number;
    tasks: TaskRow[];
    missedCount: number;
  }[] = [];

  for (const enr of enrollments) {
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
      orderBy: [{ sort_order: "asc" }, { title: "asc" }],
    });

    const completions = await prisma.completion.findMany({
      where: {
        user_id: user.id,
        for_date: new Date(today),
        task_id: { in: tasks.map((t) => t.id) },
      },
    });
    const byTask = new Map(completions.map((c) => [c.task_id, c.status]));

    const rows: TaskRow[] = tasks.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      duration_min: t.duration_min,
      scheduled_time: t.scheduled_time,
      kind: t.kind,
      status: byTask.get(t.id) ?? null,
    }));

    const programTaskIds = await prisma.task.findMany({
      where: { program_id: enr.program_id },
      select: { id: true },
    });
    const missedCount = await prisma.completion.count({
      where: {
        user_id: user.id,
        status: "missed",
        task_id: { in: programTaskIds.map((t) => t.id) },
      },
    });

    sections.push({
      programTitle: enr.program.title,
      week,
      tasks: rows,
      missedCount,
    });
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-display text-xl font-semibold text-olive-deep">Voices of God</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
            Welcome {profile.username}
          </h1>
          <p className="mt-1 text-sm text-mist">{today} · stay consistent, not perfect</p>
        </div>
        <div className="flex gap-2">
          {isAdminEmail(user.email) && (
            <Link
              href="/admin"
              className="rounded-lg border border-sand bg-white/70 px-3 py-2 text-sm text-ink hover:bg-white"
            >
              Admin
            </Link>
          )}
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg border border-sand bg-white/70 px-3 py-2 text-sm text-ink hover:bg-white"
            >
              Log out
            </button>
          </form>
        </div>
      </header>

      {enrollments.length === 0 ? (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-semibold text-ink">Choose your track</h2>
          <p className="mt-2 text-ink/70">
            Join Category 1, Category 2, or both. Reminders cover daily habits and weekly
            activities.
          </p>
          <div className="mt-6">
            <EnrollButtons
              programs={programs.map((p) => ({
                id: p.id,
                title: p.title,
                description: p.description,
                enrolled: enrolledIds.has(p.id),
              }))}
            />
          </div>
        </section>
      ) : (
        <>
          {programs.some((p) => !enrolledIds.has(p.id)) && (
            <section className="mt-10">
              <h2 className="mb-4 font-display text-xl font-semibold text-ink">
                Add another track
              </h2>
              <EnrollButtons
                programs={programs.map((p) => ({
                  id: p.id,
                  title: p.title,
                  description: p.description,
                  enrolled: enrolledIds.has(p.id),
                }))}
              />
            </section>
          )}

          {sections.map((section) => (
            <section key={section.programTitle} className="mt-12">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">
                    {section.programTitle}
                  </h2>
                  <p className="text-sm text-mist">
                    Week {section.week} of 4 · Did you do these today?
                  </p>
                </div>
                <p className="rounded-full bg-rose/10 px-3 py-1 text-xs font-medium text-rose">
                  Missed total: {section.missedCount}
                </p>
              </div>
              <TaskChecklist tasks={section.tasks} />
            </section>
          ))}
        </>
      )}
    </main>
  );
}
