import { getMember } from "@/lib/member";
import { nairobiNow, weekName } from "@/lib/dates";
import { DAY_NAMES, DAY_SHORT, formatTime } from "@/lib/schedule";
import { Card, PageHeader, Pill } from "@/components/app/ui";

const TONES = ["bg-coral", "bg-sunny text-sunny-ink", "bg-lagoon", "bg-ocean", "bg-sidebar"];

export default async function MeetingsPage() {
  const m = await getMember();
  const week = m.cat2?.week ?? 1;
  const agenda = (m.cat2?.program.tasks ?? []).filter(
    (t) => t.is_active && t.week_number === week && t.kind === "weekly"
  );
  const theme = agenda[0]?.description?.replace(/^Week \d+:\s*/, "");

  const now = nairobiNow();
  const nowHHMM = `${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}`;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`${weekName(week)} · ${m.cat2?.weekRange ?? ""}`}
        title="Meetings this week"
      />

      {m.meetings.length === 0 ? (
        <Card>
          <p className="py-6 text-center text-sm text-muted">No meetings this week.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {m.meetings.map((meeting, i) => {
            const isToday = meeting.day_of_week === m.weekday;
            const past =
              meeting.day_of_week < m.weekday || (isToday && meeting.end_time <= nowHHMM);
            return (
              <div
                key={meeting.id}
                className={`relative overflow-hidden rounded-2xl ${TONES[i % TONES.length]} p-5 shadow-md ${
                  TONES[i % TONES.length].includes("sunny") ? "" : "text-white"
                } ${past ? "opacity-60" : ""}`}
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/20" />
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-white/25">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                      {DAY_SHORT[meeting.day_of_week]}
                    </span>
                    <span className="text-lg font-bold leading-none">{formatTime(meeting.start_time).split(" ")[0]}</span>
                  </div>
                  {isToday && !past && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-coral">Today</span>
                  )}
                  {past && <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">Done</span>}
                </div>
                <p className="mt-4 text-lg font-bold">
                  {DAY_NAMES[meeting.day_of_week]}
                  {m.cat2 && (
                    <span className="font-semibold text-white/85">
                      {" "}
                      {meeting.date.toLocaleDateString(
                        "en-GB",
                        { day: "numeric", month: "short", timeZone: "UTC" }
                      )}
                    </span>
                  )}
                </p>
                <p className="font-semibold text-white/95">
                  {formatTime(meeting.start_time)} – {formatTime(meeting.end_time)}
                </p>
                <p className="mt-1 text-sm text-white/85">{meeting.title}</p>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="What we'll discuss" tone="lagoon" className="lg:col-span-2" action={<Pill tone="lagoon">Week {week}</Pill>}>
          {theme && <p className="-mt-2 mb-3 text-lg font-bold text-navy">{theme}</p>}
          {agenda.length ? (
            <ol className="space-y-2">
              {agenda.map((t, i) => (
                <li key={t.id} className="flex items-start gap-3 rounded-xl bg-canvas p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lagoon text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium text-navy">{t.title}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">The agenda for this week will appear here.</p>
          )}
        </Card>

        <Card title="Reminder" tone="sunny">
          <p className="text-sm text-muted">You&rsquo;ll get an email every day at</p>
          <p className="mt-1 text-3xl font-bold text-navy">{formatTime(m.settings.meeting_reminder_time)}</p>
          <p className="mt-2 text-sm text-muted">
            listing this week&rsquo;s meeting times and topic, so you can plan ahead.
          </p>
        </Card>
      </div>
    </div>
  );
}
