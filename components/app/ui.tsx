type Tone = "coral" | "lagoon" | "sunny" | "ocean";

const TONE_BG: Record<Tone, string> = {
  coral: "bg-[#FF8A71]",
  lagoon: "bg-[#26C2A3]",
  sunny: "bg-[#F9C87C]",
  ocean: "bg-[#00B5AD]",
};

const TONE_SOFT: Record<Tone, string> = {
  coral: "bg-[#FFE8E2] text-[#FF8A71]",
  lagoon: "bg-[#D6F5ED] text-[#26C2A3]",
  sunny: "bg-[#FFF3DC] text-[#603f10]",
  ocean: "bg-[#D2F4F2] text-[#00B5AD]",
};

const TONE_BAR: Record<Tone, string> = {
  coral: "bg-[#FF8A71]",
  lagoon: "bg-[#26C2A3]",
  sunny: "bg-[#F9C87C]",
  ocean: "bg-[#00B5AD]",
};

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ocean">{eyebrow}</p>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy md:text-3xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}

/** Solid colour tile with one headline number — matches the reference dashboard widgets. */
export function StatTile({
  tone,
  label,
  value,
  hint,
}: {
  tone: Tone;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${TONE_BG[tone]} p-5 shadow-md ${
        tone === "sunny" ? "text-[#603f10]" : "text-white"
      }`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/20" />
      <div className="pointer-events-none absolute -bottom-10 left-8 h-20 w-20 rounded-full bg-white/10" />
      <p className="relative text-[11px] font-bold uppercase tracking-[0.14em] opacity-90">{label}</p>
      <p className="relative mt-2 text-4xl font-bold leading-none tabular-nums">{value}</p>
      {hint && <p className="relative mt-2 text-xs font-medium opacity-90">{hint}</p>}
    </div>
  );
}

/** Full-bleed solid colour panel (like Tasks / Downloads cards in the mock). */
export function ColorPanel({
  tone,
  title,
  children,
  className = "",
}: {
  tone: Tone;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-2xl ${TONE_BG[tone]} p-5 shadow-md ${
        tone === "sunny" ? "text-[#603f10]" : "text-white"
      } ${className}`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/15" />
      {title && (
        <h2 className="relative mb-3 text-xs font-bold uppercase tracking-[0.16em] opacity-90">{title}</h2>
      )}
      <div className="relative">{children}</div>
    </section>
  );
}

export function Card({
  title,
  tone,
  action,
  children,
  className = "",
}: {
  title?: string;
  tone?: Tone;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-navy/5 bg-surface shadow-md ${className}`}
    >
      {tone && <div className={`h-2 w-full ${TONE_BAR[tone]}`} aria-hidden />}
      <div className="p-4 md:p-5">
        {title && (
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-bold uppercase tracking-wide text-navy">
              {tone && <span className={`h-2.5 w-2.5 rounded-full ${TONE_BG[tone]}`} aria-hidden />}
              {title}
            </h2>
            {action}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Pill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${TONE_SOFT[tone]}`}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  tone = "lagoon",
  size = "md",
  label,
}: {
  value: number;
  tone?: Tone;
  size?: "sm" | "md";
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-navy/10 ${size === "sm" ? "h-1.5" : "h-2.5"}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className={`h-full rounded-full ${TONE_BG[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Circular progress (0–1) with the percentage in the middle. */
export function ProgressRing({ value, size = 96, label }: { value: number; size?: number; label: string }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${pct}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#f9c87c"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center text-white">
        <span className="text-xl font-bold leading-none tabular-nums">{pct}%</span>
        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-white/85">done</span>
      </span>
    </div>
  );
}

export type DayBar = { label: string; date: string; done: number; total: number; isToday: boolean; future: boolean };

const BAR_COLORS = [
  "bg-[#FF8A71]",
  "bg-[#26C2A3]",
  "bg-[#F9C87C]",
  "bg-[#00B5AD]",
  "bg-[#FF8A71]",
  "bg-[#26C2A3]",
  "bg-[#F9C87C]",
];

/** Single-series bar chart: share of daily habits completed per day. */
export function WeekBars({ days }: { days: DayBar[] }) {
  return (
    <div>
      <div className="flex h-36 items-end gap-2 border-b border-navy/10 pb-px" aria-hidden>
        {days.map((d, i) => {
          const pct = d.total ? d.done / d.total : 0;
          return (
            <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end" tabIndex={0}>
              <span className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-sidebar px-2 py-1 text-xs text-white opacity-0 shadow transition group-hover:opacity-100 group-focus:opacity-100">
                {d.future ? "Upcoming" : `${d.done}/${d.total} done`}
              </span>
              <div
                className={`mx-auto w-full max-w-[28px] rounded-t ${
                  d.future ? "bg-navy/10" : BAR_COLORS[i % BAR_COLORS.length]
                }`}
                style={{ height: d.future ? "6%" : `${Math.max(pct * 100, 8)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2" aria-hidden>
        {days.map((d) => (
          <span
            key={d.date}
            className={`flex-1 text-center text-xs ${d.isToday ? "font-bold text-coral" : "text-muted"}`}
          >
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Daily habits completed, last 7 days</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <th scope="row">{d.date}</th>
              <td>{d.future ? "upcoming" : `${d.done} of ${d.total}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
