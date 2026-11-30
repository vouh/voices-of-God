import { getMember } from "@/lib/member";
import { memberProgress } from "@/lib/progress";
import { CATEGORY_1, CATEGORY_2 } from "@/lib/plan-content";
import { PageHeader } from "@/components/app/ui";
import { PlanView } from "@/components/app/PlanView";

/** The whole programme (from the PDFs) with each activity marked done / not done. */
export default async function PlanPage() {
  const m = await getMember();
  const progress = await memberProgress(m);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={`${m.program.start} → ${m.program.end} · weeks run Monday to Sunday`} title="The plan" />
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <span className="rounded-full bg-lagoon-soft px-2.5 py-1 text-lagoon">Done</span>
        <span className="rounded-full bg-coral-soft px-2.5 py-1 text-coral">Not done</span>
        <span className="rounded-full bg-sunny-soft px-2.5 py-1 text-sunny-ink">Partly (daily habits)</span>
        <span className="rounded-full bg-ocean-soft px-2.5 py-1 text-ocean">Open now</span>
        <span className="rounded-full bg-navy/10 px-2.5 py-1 text-muted">Upcoming</span>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <PlanView plan={CATEGORY_1} progress={progress.cat1} currentWeek={m.cat1?.week ?? 1} tone="coral" />
        <PlanView plan={CATEGORY_2} progress={progress.cat2} currentWeek={m.cat2?.week ?? 1} tone="lagoon" />
      </div>
    </div>
  );
}
