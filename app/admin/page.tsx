import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient, isAdminEmail } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { adminDeleteTask, adminUpsertTask } from "@/app/actions";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/dashboard");

  const programs = await prisma.program.findMany({
    orderBy: { sort_order: "asc" },
    include: { tasks: { orderBy: [{ week_number: "asc" }, { sort_order: "asc" }] } },
  });

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-sm text-olive hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Admin · tasks</h1>
          <p className="mt-1 text-sm text-mist">Add or update times, weeks, and reminders.</p>
        </div>
      </div>

      <section className="mt-10 rounded-xl border border-sand bg-white/70 p-6">
        <h2 className="font-display text-xl font-semibold">Add task</h2>
        <form action={adminUpsertTask} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Program
            <select
              name="program_id"
              required
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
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
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="text-sm md:col-span-2">
            Description
            <input name="description" className="mt-1 w-full rounded-lg border border-sand px-3 py-2" />
          </label>
          <label className="text-sm">
            Kind
            <select name="kind" className="mt-1 w-full rounded-lg border border-sand px-3 py-2">
              <option value="daily">daily</option>
              <option value="weekly">weekly</option>
              <option value="group">group</option>
            </select>
          </label>
          <label className="text-sm">
            Week (1–4, blank = every week / mandatory daily)
            <input
              name="week_number"
              type="number"
              min={1}
              max={4}
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Day (1=Mon…7=Sun, blank = any)
            <input
              name="day_of_week"
              type="number"
              min={1}
              max={7}
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Time HH:MM (Nairobi)
            <input
              name="scheduled_time"
              placeholder="06:30"
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Duration (min)
            <input
              name="duration_min"
              type="number"
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Sort order
            <input
              name="sort_order"
              type="number"
              defaultValue={0}
              className="mt-1 w-full rounded-lg border border-sand px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="is_active" defaultChecked /> Active
          </label>
          <button
            type="submit"
            className="rounded-lg bg-olive px-4 py-2 text-sm font-medium text-parchment md:col-span-2"
          >
            Save task
          </button>
        </form>
      </section>

      {programs.map((program) => (
        <section key={program.id} className="mt-10">
          <h2 className="font-display text-2xl font-semibold text-ink">{program.title}</h2>
          <ul className="mt-4 space-y-3">
            {program.tasks.map((task) => (
              <li
                key={task.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-sand bg-white/60 p-4"
              >
                <div>
                  <p className="font-medium">{task.title}</p>
                  <p className="text-xs text-mist">
                    {task.kind}
                    {task.week_number != null ? ` · week ${task.week_number}` : ""}
                    {task.day_of_week != null ? ` · day ${task.day_of_week}` : ""}
                    {task.scheduled_time ? ` · ${task.scheduled_time}` : " · no fixed time"}
                    {!task.is_active ? " · inactive" : ""}
                  </p>
                </div>
                <form
                  action={async () => {
                    "use server";
                    await adminDeleteTask(task.id);
                  }}
                >
                  <button type="submit" className="text-sm text-rose hover:underline">
                    Delete
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
