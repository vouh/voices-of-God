import { weekName, WRAP_UP_WEEK } from "@/lib/dates";
import type { PlanCategory } from "@/lib/plan-content";
import type { ActivityStatus, TrackProgress } from "@/lib/progress";
import { Card, Pill, ProgressBar } from "@/components/app/ui";

const STATUS: Record<ActivityStatus, { label: string; cls: string }> = {
  done: { label: "Done", cls: "bg-lagoon-soft text-lagoon" },
  not_done: { label: "Not done", cls: "bg-coral-soft text-coral" },
  partial: { label: "Partly", cls: "bg-sunny-soft text-sunny-ink" },
  open: { label: "Open", cls: "bg-ocean-soft text-ocean" },
  upcoming: { label: "Upcoming", cls: "bg-navy/10 text-muted" },
};

export function StatusBadge({ status, done, total }: { status: ActivityStatus; done?: number; total?: number }) {
  const s = STATUS[status];
  const counts = total && total > 1 && status !== "upcoming" ? ` · ${done}/${total} days` : "";
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>
      {s.label}
      {counts}
    </span>
  );
}

/**
 * One category, week by week, as in the PDFs: focus, every activity with its status,
 * and the end-of-week expectations.
 */
export function PlanView({
  plan,
  progress,
  currentWeek,
  tone,
}: {
  plan: PlanCategory;
  progress: TrackProgress | null;
  currentWeek: number;
  tone: "coral" | "lagoon";
}) {
  return (
    <Card title={plan.title} tone={tone} action={progress && <Pill tone={tone}>{progress.pct}% done</Pill>}>
      <p className="-mt-2 text-sm text-muted">{plan.description}</p>

      {plan.daily.length > 0 && (
        <div className="mt-4 rounded-xl bg-coral-soft/60 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-coral">Mandatory every day · about 12 minutes</p>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {plan.daily.map((d) => (
              <li key={d.title} className="text-sm text-navy">
                <span className="font-semibold">{d.title}</span>
                {d.mins ? <span className="text-muted"> · {d.mins} min</span> : null}
                {d.description && <span className="block text-xs text-muted">{d.description}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-5 space-y-4">
        {plan.weeks.map((w) => {
          const wp = progress?.weeks.find((x) => x.week === w.week);
          const state = w.week < currentWeek ? "past" : w.week === currentWeek ? "now" : "next";
          return (
            <details
              key={w.week}
              open={state === "now"}
              className={`group rounded-xl border ${
                state === "now" ? "border-ocean/40 bg-ocean-soft/40" : "border-navy/10 bg-surface"
              }`}
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">
                    {weekName(w.week)}
                    {wp && ` · ${wp.range}`}
                    {state === "now" && <span className="ml-2 rounded-full bg-ocean px-2 py-0.5 text-white">This week</span>}
                  </p>
                  <p className="mt-1 font-bold text-navy">
                    {w.week === WRAP_UP_WEEK ? "★ " : ""}
                    {w.title}
                  </p>
                  <p className="mt-0.5 text-sm text-muted">{w.focus}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  {wp && <span className="text-lg font-bold text-navy tabular-nums">{wp.pct}%</span>}
                  <span className="text-xs text-muted group-open:hidden">Show</span>
                  <span className="hidden text-xs text-muted group-open:inline">Hide</span>
                </div>
              </summary>

              <div className="border-t border-navy/10 px-4 pb-4 pt-3">
                {wp && (
                  <div className="mb-3">
                    <ProgressBar value={wp.pct} tone={tone} label={`${weekName(w.week)} progress`} />
                  </div>
                )}
                <ul className="divide-y divide-navy/5">
                  {(wp?.items ?? []).map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy">
                          {item.detail && (
                            <span className="mr-1.5 text-xs font-bold uppercase tracking-wide text-muted">{item.detail}</span>
                          )}
                          {item.title}
                        </p>
                        {item.description && item.kind === "group" && (
                          <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                        )}
                      </div>
                      <StatusBadge status={item.status} done={item.done} total={item.total} />
                    </li>
                  ))}
                </ul>
                {w.expectations.length > 0 && (
                  <div className="mt-3 rounded-lg bg-canvas p-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted">End-of-week expectations</p>
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-sm text-navy/85">
                      {w.expectations.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl border border-navy/10 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">By the end of the programme</p>
        <ul className="mt-2 grid gap-1 text-sm text-navy/85 sm:grid-cols-2">
          {plan.overall.map((o) => (
            <li key={o} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-navy/30" aria-hidden />
              {o}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm italic text-muted">{plan.principle}</p>
      </div>
    </Card>
  );
}
