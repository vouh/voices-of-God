import Link from "next/link";
import { getMember } from "@/lib/member";
import { memberProgress } from "@/lib/progress";
import { todayItems } from "@/lib/today";
import { formatLongDate, nairobiNow, weekName } from "@/lib/dates";
import { DAY_NAMES, formatTime } from "@/lib/schedule";
import { TaskChecklist } from "@/components/TaskChecklist";
import { Card, ColorPanel, Pill, ProgressBar, ProgressRing, StatTile } from "@/components/app/ui";

function greeting() {
  const h = nairobiNow().getUTCHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function TodayPage() {
  const m = await getMember();
  const window = { start: m.program.start, end: m.program.end };
  const [today, journey] = await Promise.all([
    todayItems(m.user.id, { cat1: m.cat1, cat2: m.cat2 }, window),
    memberProgress(m),
  ]);

  const doneCount = (items: typeof today.cat1) => items.filter((i) => i.status === "done").length;
  const all = [...today.mandatory, ...today.cat1Day, ...today.sessions, ...today.cat2];
  const ring = all.length ? doneCount(all) / all.length : 0;

  // Next meeting later today or later this week (inside the programme window)
  const now = nairobiNow();
  const nowHHMM = `${String(now.getUTCHours()).padStart(2, "0")}:${String(now.getUTCMinutes()).padStart(2, "0")}`;
  const next = m.meetings
    .filter((x) => x.day_of_week > m.weekday || (x.day_of_week === m.weekday && x.end_time > nowHHMM))
    .sort((a, b) => a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time))[0];

  const dateLabel = formatLongDate(m.today);
  const dayLabel =
    m.program.dayNumber < 1
      ? `Starts ${m.program.start}`
      : m.program.dayNumber > m.program.totalDays
        ? "Journey complete"
        : `Day ${m.program.dayNumber} of ${m.program.totalDays}`;

  return (
    <div className="space-y-4">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon p-4 text-white shadow-md md:p-6">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-sunny/25" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white/85">
              {greeting()} · {dateLabel}
            </p>
            <h1 className="mt-0.5 truncate text-xl font-bold md:text-2xl">{m.profile.username}</h1>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-white/20 px-2.5 py-1">{dayLabel}</span>
              {m.cat1 && (
                <span className="rounded-full bg-white/20 px-2.5 py-1">
                  {weekName(m.cat1.week)} · {m.cat1.weekRange}
                </span>
              )}
            </div>
            {today.pending.length > 0 ? (
              <Link
                href="/check-in"
                className="mt-3 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-3.5 text-sm font-bold text-ocean shadow-sm hover:bg-white/90"
              >
                Check in · {today.pending.length} left →
              </Link>
            ) : all.length > 0 ? (
              <p className="mt-3 text-sm font-semibold text-white/95">All of today&rsquo;s activities are done. 🥳</p>
            ) : null}
          </div>
          <ProgressRing value={ring} size={76} label="Today's activities done" />
        </div>
      </section>

      {!m.program.open && (
        <p className="rounded-2xl bg-sunny-soft px-4 py-3 text-sm font-medium text-sunny-ink">
          The journey runs {m.program.start} → {m.program.end}. There are no activities to answer outside those dates.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          tone="sunny"
          label="Daily habits"
          value={`${doneCount(today.mandatory)}/${today.mandatory.length}`}
          hint="mandatory · every day"
        />
        <StatTile
          tone="coral"
          label="Today's activity"
          value={`${doneCount(today.cat1Day)}/${today.cat1Day.length}`}
          hint="Category 1 · this day only"
        />
        <StatTile
          tone="lagoon"
          label="Sessions"
          value={`${doneCount(today.sessions)}/${today.sessions.length}`}
          hint="online · today"
        />
        <StatTile tone="ocean" label="Journey" value={`${journey.overall.pct}%`} hint="of all activities" />
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          {today.catchUp.length > 0 && (
            <Card title="Yesterday · Mon 30 Nov" tone="sunny" action={<Pill tone="sunny">Catch-up</Pill>}>
              <p className="-mt-2 mb-2 text-xs text-muted">
                Day one had issues, so everyone starts again from 0. Did you do these on Monday? Yes or No.
              </p>
              <TaskChecklist tasks={today.catchUp} accent="sunny" />
            </Card>
          )}

          <Card
            title="Mandatory daily habits"
            tone="sunny"
            action={<Pill tone="sunny">Every day</Pill>}
          >
            <p className="-mt-2 mb-2 text-xs text-muted">Same every day. Tap Done, then tell us about it.</p>
            <TaskChecklist
              tasks={today.mandatory}
              accent="sunny"
              emptyText="No mandatory daily habits set up yet."
            />
          </Card>

          <Card
            title="Today · Category 1 activity"
            tone="coral"
            action={m.cat1 && <Pill tone="coral">{weekName(m.cat1.week)}</Pill>}
          >
            <p className="-mt-2 mb-2 text-xs text-muted">For today only — it leaves when the day ends.</p>
            <TaskChecklist
              tasks={today.cat1Day}
              accent="coral"
              emptyText="No Category 1 day activity scheduled for today."
            />
          </Card>

          {today.sessions.length > 0 && (
            <Card title="Online sessions today" tone="ocean" action={<Pill tone="ocean">Today</Pill>}>
              <p className="-mt-2 mb-2 text-xs text-muted">Tap Done once you&rsquo;ve attended.</p>
              <TaskChecklist tasks={today.sessions} accent="ocean" emptyText="No sessions today." />
            </Card>
          )}

          <Card
            title="This week · Category 2"
            tone="lagoon"
            action={m.cat2 && <Pill tone="lagoon">{weekName(m.cat2.week)}</Pill>}
          >
            <p className="-mt-2 mb-2 text-xs text-muted">Open all week — tap Done when it&rsquo;s finished.</p>
            <TaskChecklist tasks={today.cat2} accent="lagoon" emptyText="No Category 2 checkpoints this week." />
          </Card>
          <p className="px-1 text-xs text-muted">
            Anything not done leaves Today when the day ends (Category 2 checkpoints at the end of the
            week). Everything you mark Done counts toward your journey %.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card title="Your progress" tone="ocean">
            <div className="flex items-end justify-between">
              <p className="text-sm font-semibold text-muted">Whole journey</p>
              <p className="text-3xl font-bold text-navy tabular-nums">{journey.overall.pct}%</p>
            </div>
            <div className="mt-2">
              <ProgressBar value={journey.overall.pct} tone="ocean" label="Whole journey progress" />
            </div>
            <ul className="mt-4 space-y-3 text-sm">
              {[
                { label: "Category 1", value: journey.cat1?.pct, tone: "coral" as const },
                { label: "Category 2", value: journey.cat2?.pct, tone: "lagoon" as const },
              ]
                .filter((r) => r.value != null)
                .map((r) => (
                  <li key={r.label}>
                    <div className="mb-1 flex justify-between gap-2">
                      <span className="text-muted">{r.label}</span>
                      <span className="font-bold text-navy tabular-nums">{r.value}%</span>
                    </div>
                    <ProgressBar value={r.value!} tone={r.tone} size="sm" label={`${r.label} progress`} />
                  </li>
                ))}
            </ul>
            <div className="mt-4 flex gap-4 text-sm font-semibold">
              <Link href="/dashboard/journey" className="text-ocean hover:underline">
                My journey →
              </Link>
              <Link href="/dashboard/plan" className="text-ocean hover:underline">
                Full plan →
              </Link>
            </div>
          </Card>

          <ColorPanel tone="coral" title="Next meeting">
            {next ? (
              <>
                <p className="text-2xl font-bold">{next.day_of_week === m.weekday ? "Today" : DAY_NAMES[next.day_of_week]}</p>
                <p className="text-lg font-semibold text-white/95">
                  {formatTime(next.start_time)} – {formatTime(next.end_time)}
                </p>
                <p className="mt-1 text-sm text-white/90">{next.title}</p>
              </>
            ) : (
              <p className="text-lg font-semibold">No more meetings this week</p>
            )}
            <Link
              href="/dashboard/meetings"
              className="mt-4 inline-flex rounded-xl bg-white/25 px-3 py-2 text-sm font-bold hover:bg-white/35"
            >
              All meetings →
            </Link>
          </ColorPanel>
        </div>
      </div>
    </div>
  );
}
