import { redirect } from "next/navigation";
import { getMember } from "@/lib/member";
import { todayItems } from "@/lib/today";
import { formatLongDate } from "@/lib/dates";
import { CheckIn } from "@/components/CheckIn";

export const dynamic = "force-dynamic";

/** Shown right after login: today's unanswered activities, one at a time. */
export default async function CheckInPage() {
  const m = await getMember();
  const { pending } = await todayItems(
    m.user.id,
    { cat1: m.cat1, cat2: m.cat2 },
    { start: m.program.start, end: m.program.end }
  );
  if (pending.length === 0) redirect("/dashboard");

  return (
    <CheckIn name={m.profile.username!} items={pending} dateLabel={formatLongDate(m.today)} />
  );
}
