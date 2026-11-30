import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getReminderSettings, CAT1_SLUG, CAT2_SLUG } from "@/lib/schedule";
import { programWeekNumber } from "@/lib/dates";
import { userProgress } from "@/lib/progress";
import { CATEGORY_1, CATEGORY_2 } from "@/lib/plan-content";
import { PageHeader, StatTile } from "@/components/app/ui";
import { PlanView } from "@/components/app/PlanView";

export const dynamic = "force-dynamic";

/** Admin: one member's completed and uncompleted activities, week by week. */
export default async function AdminMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await prisma.profile.findUnique({
    where: { id },
    include: { enrollments: { where: { is_active: true }, include: { program: { include: { tasks: true } } } } },
  });
  if (!profile) notFound();

  const settings = await getReminderSettings();
  const p = await userProgress(profile.id, { start: settings.program_start, end: settings.program_end }, profile.enrollments);
  const weekOf = (slug: string) => {
    const e = profile.enrollments.find((x) => x.program.slug === slug);
    return e ? programWeekNumber(e.start_date) : 1;
  };
  const items = [...(p.cat1?.weeks ?? []), ...(p.cat2?.weeks ?? [])].flatMap((w) => w.items);
  const done = items.filter((i) => i.status === "done").length;
  const notDone = items.filter((i) => i.status === "not_done" || i.status === "partial").length;

  return (
    <div className="space-y-5">
      <Link href="/admin/members" className="text-sm font-semibold text-ocean hover:underline">
        ← All members
      </Link>
      <PageHeader eyebrow={profile.email} title={profile.username ?? "No name yet"} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="ocean" label="Whole journey" value={`${p.overall.pct}%`} hint={`${p.overall.done} of ${p.overall.total}`} />
        <StatTile tone="sunny" label="So far" value={`${p.overall.pctSoFar}%`} hint="of what's been due" />
        <StatTile tone="lagoon" label="Done" value={`${done}`} hint="activities" />
        <StatTile tone="coral" label="Not done" value={`${notDone}`} hint="missed or partly" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <PlanView plan={CATEGORY_1} progress={p.cat1} currentWeek={weekOf(CAT1_SLUG)} tone="coral" />
        <PlanView plan={CATEGORY_2} progress={p.cat2} currentWeek={weekOf(CAT2_SLUG)} tone="lagoon" />
      </div>
    </div>
  );
}
