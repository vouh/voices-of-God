/** Simple Africa/Nairobi helpers without extra deps (UTC+3, no DST). */
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

export function nairobiNow(date = new Date()): Date {
  return new Date(date.getTime() + NAIROBI_OFFSET_MS);
}

export function nairobiDateString(date = new Date()): string {
  const d = nairobiNow(date);
  return d.toISOString().slice(0, 10);
}

export function nairobiWeekday(date = new Date()): number {
  // JS: 0=Sun…6=Sat → plan uses 1=Mon…7=Sun
  const js = nairobiNow(date).getUTCDay();
  return js === 0 ? 7 : js;
}

export function programWeekNumber(startDate: Date | string, today = new Date()): number {
  const start =
    typeof startDate === "string"
      ? new Date(startDate + "T00:00:00.000Z")
      : new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));
  const todayStr = nairobiDateString(today);
  const todayUtc = new Date(todayStr + "T00:00:00.000Z");
  const diffDays = Math.floor((todayUtc.getTime() - start.getTime()) / 86400000);
  if (diffDays < 0) return 1;
  return Math.min(4, Math.floor(diffDays / 7) + 1);
}

export function parseHHMM(time: string): { hours: number; minutes: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}
