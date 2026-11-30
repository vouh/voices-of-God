import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/member";
import { getReminderSettings } from "@/lib/schedule";
import { userProgress, type UserProgress } from "@/lib/progress";
import { PageHeader, ProgressBar } from "@/components/app/ui";

export const dynamic = "force-dynamic";

function statusCounts(p: UserProgress) {
  const items = [...(p.cat1?.weeks ?? []), ...(p.cat2?.weeks ?? [])].flatMap((w) => w.items);
  return {
    done: items.filter((i) => i.status === "done").length,
    notDone: items.filter((i) => i.status === "not_done" || i.status === "partial").length,
  };
}

/** Admin: everyone using the system and how far they've got. */
export default async function AdminMembersPage() {
  await requireAdminPage();
  const settings = await getReminderSettings();
  const window = { start: settings.program_start, end: settings.program_end };

  const profiles = await prisma.profile.findMany({
    orderBy: { created_at: "asc" },
    include: {
      enrollments: { where: { is_active: true }, include: { program: { include: { tasks: true } } } },
      completions: { orderBy: { answered_at: "desc" }, take: 1, select: { answered_at: true } },
    },
  });

  const rows = await Promise.all(
    profiles.map(async (p) => {
      const progress = await userProgress(p.id, window, p.enrollments);
      return { profile: p, progress, counts: statusCounts(progress), lastAnswer: p.completions[0]?.answered_at ?? null };
    })
  );

  const fmt = (d: Date) =>
    d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" });

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader eyebrow="Settings" title="Members" />
      <p className="-mt-4 text-sm text-muted">
        {rows.length} {rows.length === 1 ? "person" : "people"} · progress across Category 1 and 2. Open a member to see
        every activity they have done and not done.
      </p>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-navy/20 p-8 text-center text-muted">No members yet.</p>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {rows.map(({ profile, progress, counts, lastAnswer }) => (
            <li key={profile.id}>
              <Link
                href={`/admin/members/${profile.id}`}
                className="block rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-navy/5 transition hover:shadow-md hover:ring-ocean/30"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunny font-bold text-[#3d2c00]">
                    {(profile.username ?? profile.email).charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-navy">{profile.username ?? "No name yet"}</p>
                    <p className="truncate text-xs text-muted">{profile.email}</p>
                  </div>
                  <span className="text-2xl font-bold text-navy tabular-nums">{progress.overall.pct}%</span>
                </div>
                <div className="mt-3">
                  <ProgressBar value={progress.overall.pct} tone="ocean" label={`${profile.username ?? profile.email} progress`} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
                  <span className="rounded-full bg-lagoon-soft px-2.5 py-1 text-lagoon">{counts.done} done</span>
                  <span className="rounded-full bg-coral-soft px-2.5 py-1 text-coral">{counts.notDone} not done</span>
                  <span className="rounded-full bg-canvas px-2.5 py-1 text-muted">So far {progress.overall.pctSoFar}%</span>
                  <span className="rounded-full bg-canvas px-2.5 py-1 text-muted">
                    C1 {progress.cat1?.pct ?? 0}% · C2 {progress.cat2?.pct ?? 0}%
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted">
                  {lastAnswer ? `Last answer ${fmt(lastAnswer)}` : "No answers yet"}
                  {profile.must_change_password ? " · still on temporary password" : ""}
                  {profile.is_disabled ? " · DISABLED" : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
