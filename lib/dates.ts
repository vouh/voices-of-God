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

export function toDateOnly(date: Date | string): Date {
  if (typeof date === "string") {
    return new Date(date.slice(0, 10) + "T00:00:00.000Z");
  }
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function dateOnlyString(date: Date | string): string {
  if (typeof date === "string") return date.slice(0, 10);
  return date.toISOString().slice(0, 10);
}

const WEEKDAYS_LONG = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Stable long label for a YYYY-MM-DD (Africa/Nairobi calendar day). */
export function formatLongDate(date: Date | string): string {
  const d = toDateOnly(date);
  return `${WEEKDAYS_LONG[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Monday (date-only, UTC midnight) of the Mon–Sun week containing `date`. */
export function mondayOf(date: Date | string): Date {
  const d = toDateOnly(date);
  const js = d.getUTCDay(); // 0=Sun … 6=Sat
  const back = js === 0 ? 6 : js - 1;
  return new Date(d.getTime() - back * 86400000);
}

/** Four teaching weeks + a final wrap-up week. Nothing repeats after week 5. */
export const PROGRAM_WEEKS = 5;
export const WRAP_UP_WEEK = 5;

export function weekName(week: number): string {
  return week === WRAP_UP_WEEK ? "Wrap-up week" : `Week ${week}`;
}

/**
 * Program weeks run Monday → Sunday. Week 1 is the Mon–Sun week containing the
 * start date; the last week (5) is the wrap-up.
 */
export function programWeekNumber(startDate: Date | string, today = new Date()): number {
  const startMon = mondayOf(startDate);
  const todayMon = mondayOf(nairobiDateString(today));
  const diffWeeks = Math.round((todayMon.getTime() - startMon.getTime()) / (7 * 86400000));
  if (diffWeeks < 0) return 1;
  return Math.min(PROGRAM_WEEKS, diffWeeks + 1);
}

/** Inclusive calendar window in Africa/Nairobi. */
export function isWithinProgramWindow(
  startDate: Date | string,
  endDate: Date | string,
  today = new Date()
): boolean {
  const todayStr = nairobiDateString(today);
  const start = dateOnlyString(startDate);
  const end = dateOnlyString(endDate);
  return todayStr >= start && todayStr <= end;
}

export function parseHHMM(time: string): { hours: number; minutes: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}
