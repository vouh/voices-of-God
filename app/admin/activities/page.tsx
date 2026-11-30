import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/member";
import { adminDeleteTask, adminUpsertTask } from "@/app/actions";
import { DAY_NAMES } from "@/lib/schedule";
import { weekName } from "@/lib/dates";
import { planFor } from "@/lib/plan-content";
import { PageHeader } from "@/components/app/ui";

/** Admin: every Category 1 and 2 activity, grouped by week, plus "Add task". */
export default async function AdminActivitiesPage() {
  await requireAdminPage();
  const programs = await prisma.program.findMany({
    orderBy: { sort_order: "asc" },
    include: {
      tasks: {
        orderBy: [{ week_number: "asc" }, { day_of_week: "asc" }, { sort_order: "asc" }],
        include: { _count: { select: { completions: true } } },
      },
    },
  });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Settings" title="Activities" />
      <p className="-mt-4 text-sm text-muted">
        Category 1 and 2 activities by week, as in the PDFs. Weeks run Monday to Sunday; week 5 is the wrap-up.
      </p>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        {programs.map((program, pi) => {
          const plan = planFor(program.slug);
          const groups = [null, 1, 2, 3, 4, 5]
            .map((week) => ({ week, tasks: program.tasks.filter((t) => t.week_number === week) }))
            .filter((g) => g.tasks.length > 0);
          return (
            <section key={program.id} className="overflow-hidden rounded-2xl bg-surface shadow-md">
              <div className={`px-5 py-3 ${pi % 2 === 0 ? "bg-coral" : "bg-lagoon"}`}>
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white">{program.title}</h2>
                <p className="text-xs text-white/85">{program.tasks.filter((t) => t.is_active).length} active activities</p>
              </div>
              <div className="divide-y divide-navy/10">
                {groups.map((g) => {
                  const weekPlan = g.week != null ? plan?.weeks.find((w) => w.week === g.week) : null;
                  return (
                    <div key={g.week ?? "daily"} className="p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted">
                        {g.week == null ? "Every day" : weekName(g.week)}
                      </p>
                      {weekPlan && <p className="font-bold text-navy">{weekPlan.title}</p>}
                      <ul className="mt-2 space-y-1">
                        {g.tasks.map((task) => (
                          <li
                            key={task.id}
                            className={`flex items-start justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-canvas ${
                              task.is_active ? "" : "opacity-50"
                            }`}
                          >
                            <div className="min-w-0 text-sm">
                              <p className="font-medium text-navy">{task.title}</p>
                              <p className="text-xs text-muted">
                                {task.kind === "group" ? "Group session" : task.kind === "daily" ? "Daily" : "Activity"}
                                {task.day_of_week != null ? ` · ${DAY_NAMES[task.day_of_week]}` : ""}
                                {task.scheduled_time ? ` · ${task.scheduled_time}` : ""}
                                {task.duration_min ? ` · ${task.duration_min} min` : ""}
                                {` · ${task._count.completions} answers`}
                                {!task.is_active ? " · switched off" : ""}
                              </p>
                            </div>
                            <form
                              action={async () => {
                                "use server";
                                await adminDeleteTask(task.id);
                              }}
                            >
                              <button
                                type="submit"
                                className="rounded-lg px-2 py-1 text-xs font-bold text-coral hover:bg-coral-soft"
                                title="Deletes the activity and its answers"
                              >
                                Delete
                              </button>
                            </form>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-8">
      <section className="overflow-hidden rounded-2xl bg-surface shadow-md">
        <div className="bg-[#F9C87C] px-5 py-3 md:px-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#603f10]">Add task</h2>
        </div>
        <div className="p-5 md:p-6">
        <h2 className="sr-only">Add task</h2>
        <form action={adminUpsertTask} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Program
            <select
              name="program_id"
              required
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Title
            <input
              name="title"
              required
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Description
            <input name="description" className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2" />
          </label>
          <label className="text-sm">
            Kind
            <select name="kind" className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2">
              <option value="daily">daily</option>
              <option value="weekly">weekly</option>
              <option value="group">group</option>
            </select>
          </label>
          <label className="text-sm">
            Week (1–4, 5 = wrap-up; blank = every day)
            <input
              name="week_number"
              type="number"
              min={1}
              max={5}
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Day (1=Mon…7=Sun, blank = any)
            <input
              name="day_of_week"
              type="number"
              min={1}
              max={7}
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Time HH:MM (Nairobi)
            <input
              name="scheduled_time"
              placeholder="06:30"
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Duration (min)
            <input
              name="duration_min"
              type="number"
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Sort order
            <input
              name="sort_order"
              type="number"
              defaultValue={0}
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="is_active" defaultChecked /> Active
          </label>
          <button
            type="submit"
            className="rounded-xl bg-coral px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105 md:col-span-2"
          >
            Save task
          </button>
        </form>
        </div>
      </section>

      </div>
    </div>
  );
}
