import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app/ui";
import { createClient, isAdminEmail } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { adminDeleteMeeting, adminSaveReminderSettings, adminUpsertMeeting } from "@/app/actions";
import { dateOnlyString } from "@/lib/dates";
import { DAY_NAMES, getReminderSettings } from "@/lib/schedule";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/dashboard");

  const settings = await getReminderSettings();
  const meetings = await prisma.meeting.findMany({
    orderBy: [{ day_of_week: "asc" }, { start_time: "asc" }],
  });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader eyebrow="Settings" title="General" />
      <p className="-mt-4 text-sm text-muted">Programme dates, reminder times and meetings.</p>

      <section className="mt-10 overflow-hidden rounded-2xl bg-surface shadow-md">
        <div className="bg-[#FF8A71] px-5 py-3 md:px-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white">
            Program dates &amp; reminder times
          </h2>
        </div>
        <div className="p-5 md:p-6">
        <h2 className="sr-only">Program dates &amp; reminder times</h2>
        <p className="mt-1 text-sm text-muted">
          Weeks run Monday → Sunday (the start date is moved to its Monday when saved). The last
          week is the wrap-up and may be short — it ends on the end date. All times are 24-hour HH:MM, Africa/Nairobi. Separate several times with commas. Each
          member gets one combined email per time. See docs/REMINDERS.md.
        </p>
        <form action={adminSaveReminderSettings} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            Start date
            <input
              name="program_start"
              type="date"
              required
              defaultValue={dateOnlyString(settings.program_start)}
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            End date (track until)
            <input
              name="program_end"
              type="date"
              required
              defaultValue={dateOnlyString(settings.program_end)}
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Category 1 daily habit reminders
            <input
              name="cat1_times"
              required
              defaultValue={settings.cat1_times.join(", ")}
              placeholder="06:00, 12:00, 18:00, 00:00"
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Category 2 checkpoint reminders
            <input
              name="cat2_times"
              required
              defaultValue={settings.cat2_times.join(", ")}
              placeholder="08:00, 12:00, 18:00"
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Daily &ldquo;meetings this week&rdquo; reminder
            <input
              name="meeting_reminder_time"
              required
              defaultValue={settings.meeting_reminder_time}
              placeholder="18:00"
              className="mt-1 w-full rounded-lg border border-navy/15 px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-xl bg-[#26C2A3] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105 md:col-span-2"
          >
            Save dates &amp; reminder times
          </button>
        </form>
        </div>
      </section>

      <section className="mt-10 overflow-hidden rounded-2xl bg-surface shadow-md">
        <div className="bg-[#26C2A3] px-5 py-3 md:px-6">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-white">Weekly meetings</h2>
        </div>
        <div className="p-5 md:p-6">
        <h2 className="sr-only">Weekly meetings</h2>
        <p className="mt-1 text-sm text-muted">
          Online sessions by default: Category 1 Bible Learning (Fri), Category 1 Conversations
          (Sat), Category 2 (Sun). Changing the day here also moves the matching check-in activity
          so members only see it on that weekday. Members get them on Today and in meeting reminders.
        </p>
        <ul className="mt-4 space-y-3">
          {meetings.map((m) => (
            <li key={m.id} className="rounded-xl border border-navy/10 bg-canvas/60 p-3">
              <form action={adminUpsertMeeting} className="grid items-end gap-2 sm:grid-cols-6">
                <input type="hidden" name="id" value={m.id} />
                <MeetingFields
                  title={m.title}
                  week={m.week_number}
                  day={m.day_of_week}
                  start={m.start_time}
                  end={m.end_time}
                  active={m.is_active}
                />
                <button
                  type="submit"
                  className="rounded-lg bg-lagoon px-3 py-2 text-sm font-medium text-white"
                >
                  Save
                </button>
              </form>
              <form
                action={async () => {
                  "use server";
                  await adminDeleteMeeting(m.id);
                }}
                className="mt-2 text-right"
              >
                <button type="submit" className="text-sm text-coral hover:underline">
                  Delete meeting
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form
          action={adminUpsertMeeting}
          className="mt-4 grid items-end gap-2 rounded-lg border border-dashed border-navy/20 p-3 sm:grid-cols-6"
        >
          <MeetingFields title="Category 1 · Bible Learning" week={null} day={5} start="21:00" end="21:30" active />
          <button
            type="submit"
            className="rounded-xl border-2 border-lagoon px-3 py-2 text-sm font-bold text-lagoon hover:bg-lagoon-soft"
          >
            Add meeting
          </button>
        </form>
        </div>
      </section>

    </div>
  );
}

function MeetingFields(props: {
  title: string;
  week: number | null;
  day: number;
  start: string;
  end: string;
  active: boolean;
}) {
  return (
    <>
      <label className="text-xs sm:col-span-2">
        Title
        <input
          name="title"
          defaultValue={props.title}
          className="mt-1 w-full rounded-lg border border-navy/15 px-2 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs sm:col-span-2">
        Repeats
        <select
          name="week_number"
          defaultValue={props.week ?? ""}
          className="mt-1 w-full rounded-lg border border-navy/15 bg-surface px-2 py-1.5 text-sm"
        >
          <option value="">Every week</option>
          {[1, 2, 3, 4].map((w) => (
            <option key={w} value={w}>
              Week {w} only
            </option>
          ))}
          <option value={5}>Wrap-up week only</option>
        </select>
      </label>
      <label className="text-xs">
        Day
        <select
          name="day_of_week"
          defaultValue={props.day}
          className="mt-1 w-full rounded-lg border border-navy/15 px-2 py-1.5 text-sm"
        >
          {DAY_NAMES.slice(1).map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs">
        Start
        <input
          name="start_time"
          type="time"
          required
          defaultValue={props.start}
          className="mt-1 w-full rounded-lg border border-navy/15 px-2 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs">
        End
        <input
          name="end_time"
          type="time"
          required
          defaultValue={props.end}
          className="mt-1 w-full rounded-lg border border-navy/15 px-2 py-1.5 text-sm"
        />
      </label>
      <label className="flex items-center gap-1.5 text-xs sm:col-span-6">
        <input type="checkbox" name="is_active" defaultChecked={props.active} /> Active
      </label>
    </>
  );
}
