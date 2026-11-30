"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type IconName = "today" | "plan" | "journey" | "meetings" | "admin" | "activities" | "members";

export type NavItem = { href: string; label: string; icon: IconName };

/** What every member sees. */
export const MEMBER_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Today", icon: "today" },
  { href: "/dashboard/plan", label: "Plan", icon: "plan" },
  { href: "/dashboard/journey", label: "Journey", icon: "journey" },
  { href: "/dashboard/meetings", label: "Meetings", icon: "meetings" },
];

/** Admin-only area, kept separate from the member pages. */
export const ADMIN_ITEMS: NavItem[] = [
  { href: "/admin", label: "General", icon: "admin" },
  { href: "/admin/activities", label: "Activities", icon: "activities" },
  { href: "/admin/members", label: "Members", icon: "members" },
];

export function navItems(isAdmin: boolean): NavItem[] {
  return isAdmin ? [...MEMBER_ITEMS, { href: "/admin", label: "Settings", icon: "admin" }] : MEMBER_ITEMS;
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard" || href === "/admin") return pathname === href;
  return pathname.startsWith(href);
}

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const common = {
    className,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  };
  switch (name) {
    case "today":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "journey":
      return (
        <svg {...common}>
          <path d="M4 21V4M4 4h11l-2 4 2 4H4" />
          <circle cx="18" cy="19" r="2" />
          <path d="M8 19h8" strokeDasharray="2 2.5" />
        </svg>
      );
    case "meetings":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M3 10h18M8 3v4M16 3v4" />
          <circle cx="12" cy="15.5" r="1.6" />
        </svg>
      );
    case "plan":
      return (
        <svg {...common}>
          <rect x="4" y="3" width="16" height="18" rx="2.5" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      );
    case "activities":
      return (
        <svg {...common}>
          <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9" />
        </svg>
      );
    case "members":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <circle cx="17.5" cy="9" r="2.4" />
          <path d="M16 14.2c2.9.3 5 2.6 5 5.8" />
        </svg>
      );
    case "admin":
      return (
        <svg {...common}>
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
      );
  }
}

/** Vertical links for the desktop sidebar. */
export function SidebarNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {[...MEMBER_ITEMS, ...(isAdmin ? ADMIN_ITEMS : [])].map((item, i) => {
        const active = isActive(pathname, item.href);
        return (
          <div key={item.href}>
            {isAdmin && i === MEMBER_ITEMS.length && (
              <p className="px-3 pb-1 pt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-white/60">Settings</p>
            )}
          <Link
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active
                ? "bg-white text-[#3C5D6C] shadow-sm"
                : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
          </div>
        );
      })}
    </nav>
  );
}

/** Fixed bottom tab bar for phones. */
export function BottomNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const items = navItems(isAdmin);
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-navy/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label="Main"
    >
      <ul className={`grid ${items.length === 5 ? "grid-cols-5" : "grid-cols-4"}`}>
        {items.map((item) => {
          const active =
            item.href === "/admin" ? pathname.startsWith("/admin") : isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition ${
                  active ? "text-[#FF8A71]" : "text-[#7a93a0]"
                }`}
              >
                <span
                  className={`flex h-8 w-12 items-center justify-center rounded-full transition ${
                    active ? "bg-[#FFE8E2]" : ""
                  }`}
                >
                  <Icon name={item.icon} />
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Tabs at the top of every admin page (needed on phones, where the sidebar is hidden). */
export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto rounded-2xl bg-surface p-1 shadow-sm" aria-label="Settings">
      {ADMIN_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition ${
              active ? "bg-ocean text-white shadow-sm" : "text-muted hover:bg-canvas"
            }`}
          >
            <Icon name={item.icon} className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
