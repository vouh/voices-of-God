import Link from "next/link";
import { getMember } from "@/lib/member";
import { memberProgress, type TrackProgress } from "@/lib/progress";
import { weekName } from "@/lib/dates";
import { Card, PageHeader, ProgressBar, StatTile } from "@/components/app/ui";

function counts(t: TrackProgress | null) {
  const items = t?.weeks.flatMap((w) => w.items) ?? [];
  return {
    done: items.filter((i) => i.status === "done").length,
    notDone: items.filter((i) => i.status === "not_done").length,
    partial: items.filter((i) => i.status === "partial").length,
    open: items.filter((i) => i.status === "open").length,
  };
}

function TrackCard({
  title,
  track,
  currentWeek,
  tone,
}: {
  title: string;
  track: TrackProgress;
  currentWeek: number;
  tone: "coral" | "lagoon";
}) {
  const c = counts(track);
  return (
    <Card title={title} tone={tone}>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-canvas p-3">
          <p className="text-xs font-semibold text-muted">Whole journey</p>
          <p className="text-2xl font-bold text-navy tabular-nums">{track.pct}%</p>
        </div>
        <div className="rounded-xl bg-canvas p-3">
          <p className="text-xs font-semibold text-muted">So far</p>
          <p className="text-2xl font-bold text-navy tabular-nums">{track.pctSoFar}%</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-lagoon-soft px-2.5 py-1 text-lagoon">{c.done} done</span>
        <span className="rounded-full bg-coral-soft px-2.5 py-1 text-coral">{c.notDone} not done</span>
        {c.partial > 0 && <span className="rounded-full bg-sunny-soft px-2.5 py-1 text-sunny-ink">{c.partial} partly</span>}
        {c.open > 0 && <span className="rounded-full bg-ocean-soft px-2.5 py-1 text-ocean">{c.open} open now</span>}
      </div>

      <ul className="mt-5 space-y-3">
        {track.weeks.map((w) => (
          <li key={w.week}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
              <span className={w.week === currentWeek ? "font-bold text-navy" : "text-muted"}>
                {weekName(w.week)} <span className="text-xs">· {w.range}</span>
              </span>
              <span className="font-bold text-navy tabular-nums">
                {w.week > currentWeek ? "—" : `${w.pct}%`}
              </span>
            </div>
            <ProgressBar value={w.week > currentWeek ? 0 : w.pct} tone={tone} size="sm" label={`${weekName(w.week)} progress`} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default async function JourneyPage() {
  const m = await getMember();
  const p = await memberProgress(m);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={`${m.program.start} → ${m.program.end}`} title="My journey" />

      <section className="rounded-3xl bg-gradient-to-br from-ocean via-[#1f9bd1] to-lagoon p-5 text-white shadow-lg md:p-6">
        <p className="text-sm font-medium text-white/85">Overall progress</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-5xl font-bold tabular-nums">{p.overall.pct}%</p>
          <p className="text-sm text-white/90">
            {p.overall.done} of {p.overall.total} activities done
          </p>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-white/25" aria-hidden>
          <div className="h-full rounded-full bg-white" style={{ width: `${p.overall.pct}%` }} />
        </div>
        <p className="mt-3 text-xs text-white/85">
          Each activity is 0% until you mark it Done, then 100%. Daily habits count once per day. &ldquo;So far&rdquo; only counts
          what has already been due.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="ocean" label="So far" value={`${p.overall.pctSoFar}%`} hint="of what's been due" />
        <StatTile tone="lagoon" label="Done" value={`${p.overall.done}`} hint="activities" />
        <StatTile tone="coral" label="Category 1" value={`${p.cat1?.pct ?? 0}%`} hint="personal growth" />
        <StatTile tone="sunny" label="Category 2" value={`${p.cat2?.pct ?? 0}%`} hint="building the ministry" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {p.cat1 && <TrackCard title="Category 1 · Personal Spiritual Growth" track={p.cat1} currentWeek={m.cat1?.week ?? 1} tone="coral" />}
        {p.cat2 && <TrackCard title="Category 2 · Building Voices of God" track={p.cat2} currentWeek={m.cat2?.week ?? 1} tone="lagoon" />}
      </div>

      <p className="text-sm">
        <Link href="/dashboard/plan" className="font-semibold text-ocean hover:underline">
          See every activity, done and not done, on the plan →
        </Link>
      </p>
    </div>
  );
}
