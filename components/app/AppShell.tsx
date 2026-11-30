import { signOut } from "@/app/actions";
import Link from "next/link";
import { BottomNav, SidebarNav, type Area } from "@/components/app/NavLinks";

type Props = {
  /** "member" for /dashboard pages, "admin" for /admin pages — each has its own menu. */
  area: Area;
  username: string;
  email: string;
  isAdmin: boolean;
  children: React.ReactNode;
};

function LogoMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF8A71] text-white shadow-md">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M10.5 2h3v6h6v3h-6v11h-3V11h-6V8h6z" />
      </svg>
    </span>
  );
}

function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={
          compact
            ? "rounded-full p-2 text-[#3C5D6C]/70 hover:bg-black/5 hover:text-[#3C5D6C]"
            : "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
        }
        aria-label="Log out"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
        </svg>
        {!compact && "Log out"}
      </button>
    </form>
  );
}

/** Only link between the two areas: members ↔ admin. */
function SwitchArea({ area, compact = false }: { area: Area; compact?: boolean }) {
  const toAdmin = area === "member";
  const href = toAdmin ? "/admin" : "/dashboard";
  const label = toAdmin ? "Admin panel" : "My dashboard";
  if (compact) {
    return (
      <Link
        href={href}
        className="rounded-full bg-[#3C5D6C]/10 px-3 py-1.5 text-xs font-bold text-[#3C5D6C] hover:bg-[#3C5D6C]/15"
      >
        {label}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      className="mb-3 flex items-center justify-between rounded-xl border border-white/20 px-3 py-2.5 text-sm font-semibold text-white/90 transition hover:bg-white/10"
    >
      {label}
      <span aria-hidden>→</span>
    </Link>
  );
}

/** App frame: sidebar on desktop, top bar + bottom tabs on phones. */
export function AppShell({ area, username, email, isAdmin, children }: Props) {
  const initial = username.trim().charAt(0).toUpperCase() || "?";
  const isAdminArea = area === "admin";
  return (
    <div className="min-h-screen bg-[#E0E0E0] text-[#3C5D6C]">
      {/* Desktop sidebar — slate from the reference image */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#3C5D6C] px-4 py-6 md:flex">
        <div className="flex items-center gap-3 px-2">
          <LogoMark />
          <div>
            <p className="font-display text-xl font-semibold leading-none text-white">Voices of God</p>
            <p className="mt-1 text-xs text-white/60">{isAdminArea ? "Admin panel" : "4 weeks + wrap-up"}</p>
          </div>
        </div>
        <div className="mt-10 flex-1">
          {isAdminArea && (
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">Admin</p>
          )}
          <SidebarNav area={area} />
        </div>
        {isAdmin && <SwitchArea area={area} />}
        <div className="rounded-2xl bg-white/10 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F9C87C] font-bold text-[#603f10]">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{username}</p>
              <p className="truncate text-xs text-white/60">{email}</p>
            </div>
          </div>
          <div className="mt-2">
            <LogoutButton />
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#3C5D6C]/10 bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <p className="font-display text-lg font-semibold text-[#3C5D6C]">
            {isAdminArea ? "Admin" : "Voices of God"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {isAdmin && <SwitchArea area={area} compact />}
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F9C87C] text-sm font-bold text-[#603f10]">
            {initial}
          </span>
          <LogoutButton compact />
        </div>
      </header>

      <main className="px-4 pb-28 pt-5 md:ml-64 md:px-8 md:pb-12 md:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      <BottomNav area={area} />
    </div>
  );
}
