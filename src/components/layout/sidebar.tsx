"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Home,
  FileText,
  Users,
  LogOut,
  User,
  Settings,
  Menu,
  X,
  CalendarDays,
  CalendarRange,
  Trash2,
  CheckCheck,
  Bell,
  History,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";
import NotificationBell from "./notification-bell";

type MenuItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  alert?: boolean;
  excludePrefix?: string;
};

type SidebarProfile = {
  id?: string;
  nama?: string;
  role?: string;
  avatar_url?: string | null;
} | null;

function buildMenu(role: string | undefined, showReminderDot: boolean): MenuItem[] {
  if (role === "hr_approver") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: Home },
      { href: "/reviews", label: "Review Logbook", icon: CheckCheck },
      { href: "/profile", label: "Profil", icon: User },
    ];
  }

  const isStaff = role === "admin" || role === "super_admin";
  const items: MenuItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: Home },
    { href: "/chat", label: "Chat Intern", icon: MessagesSquare, badge: "Live" },
    {
      href: "/report",
      label: "Logbook Saya",
      icon: FileText,
      alert: showReminderDot,
      excludePrefix: "/report/calendar",
    },
    { href: "/report/calendar", label: "Kalender", icon: CalendarDays },
    { href: "/recap", label: "Rekap Mingguan", icon: CalendarRange },
  ];

  if (isStaff) {
    items.push(
      { href: "/reports", label: "Semua Logbook", icon: Users },
      { href: "/reminder", label: "Reminder", icon: Bell },
      { href: "/audit", label: "Audit Log", icon: History }
    );
  }

  if (role === "super_admin") {
    items.push({ href: "/users", label: "Kelola User", icon: Settings });
  }

  items.push(
    { href: "/trash", label: "Sampah", icon: Trash2 },
    { href: "/profile", label: "Profil", icon: User }
  );

  return items;
}

function SidebarContent({
  profile,
  hasSubmittedToday,
  onNavigate,
}: {
  profile: SidebarProfile;
  hasSubmittedToday?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const showReminderDot = profile?.role === "user" && !hasSubmittedToday;
  const menu = buildMenu(profile?.role, showReminderDot);
  const initial = profile?.nama?.charAt(0)?.toUpperCase() || "U";

  return (
    <div className="flex flex-col h-full w-full">
      {/* Brand */}
      <div className="px-4 pt-4 pb-3.5 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center dark:bg-white/90 dark:px-2.5 dark:py-1 dark:rounded-full">
            <Image
              src="/logo-maganghub.png"
              alt="Maganghub"
              width={124}
              height={34}
              className="h-6 w-auto"
            />
          </span>
          <span className="rounded-full bg-black/[0.04] dark:bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-ink/50 tabular-nums shrink-0">
            v1.5
          </span>
        </div>
        <div className="flex items-center justify-center gap-2.5 dark:bg-white/90 dark:px-2.5 dark:py-1 dark:rounded-full">
          <Image
            src="/logo-alliance.png"
            alt="Alliance World"
            width={92}
            height={26}
            className="h-4.5 w-auto opacity-85"
          />
          <span className="h-3 w-px bg-black/20" />
          <Image
            src="/logo-kemnaker.png"
            alt="Kemnaker"
            width={72}
            height={20}
            className="h-4 w-auto opacity-85"
          />
        </div>
      </div>

      {/* Profile chip */}
      <div className="mx-3 mt-3 p-3 rounded-2xl bg-ink/[0.03] border border-ink/10 shrink-0">
        <div className="flex items-center gap-3">
          {profile?.avatar_url ? (
            <div className="w-9 h-9 rounded-full shrink-0 overflow-hidden ring-1 ring-black/10 dark:ring-white/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.avatar_url}
                alt={profile.nama || "Avatar"}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-brand-primary text-white flex items-center justify-center text-xs font-semibold shrink-0 ring-1 ring-white/40">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-ink truncate leading-tight">
              {profile?.nama || "-"}
            </p>
            <span className="inline-flex items-center mt-1 rounded-full bg-brand-primary/12 text-brand-primary px-2 py-0.5 text-[10px] font-medium capitalize truncate max-w-full">
              {profile?.role?.replaceAll("_", " ") || "user"}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="Menu samping">
        <p className="px-2 pb-1.5 text-[11px] font-medium text-ink/45">Menu</p>

        <div className="flex flex-col space-y-0.5">
          {menu.map((item) => {
            const Icon = item.icon;
            const matchesBase = pathname === item.href || pathname.startsWith(item.href + "/");
            const excluded = item.excludePrefix
              ? pathname === item.excludePrefix || pathname.startsWith(item.excludePrefix + "/")
              : false;
            const active = matchesBase && !excluded;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-2xl transition-all ${
                  active
                    ? "liquid-nav-active text-ink font-semibold"
                    : "text-ink/70 hover:text-ink hover:bg-black/[0.04] dark:hover:bg-white/[0.08]"
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={active ? 2.1 : 1.75}
                  className={`shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                    active ? "text-brand-primary" : "text-ink/55 group-hover:text-ink/85"
                  }`}
                />
                <span className="text-[13px] flex-1 truncate">{item.label}</span>
                {item.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {item.badge}
                  </span>
                )}
                {item.alert && (
                  <span
                    className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0"
                    title="Belum isi logbook hari ini"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2 shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-[13px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 transition-colors group"
        >
          <LogOut size={15} className="group-hover:translate-x-0.5 transition-transform" />
          <span>Keluar</span>
        </button>
        <p className="text-center text-[11px] text-ink/45 leading-relaxed">
          © 2026 Maganghub × Alliance
        </p>
      </div>
    </div>
  );
}

export function DesktopSidebar({
  profile,
  hasSubmittedToday,
}: {
  profile: SidebarProfile;
  hasSubmittedToday?: boolean;
}) {
  return (
    <aside className="hidden md:flex w-64 shrink-0 bg-paper border-r border-black/[0.06] dark:border-white/[0.08] h-screen sticky top-0">
      <SidebarContent profile={profile} hasSubmittedToday={hasSubmittedToday} />
    </aside>
  );
}

export function MobileNav({
  profile,
  hasSubmittedToday,
  dateLabel,
  userId,
}: {
  profile: SidebarProfile;
  hasSubmittedToday?: boolean;
  dateLabel?: string;
  userId?: string;
}) {
  const [open, setOpen] = useState(false);
  const bellUserId = userId || profile?.id;

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 bg-paper border-b border-black/[0.06] dark:border-white/[0.08] px-4 md:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center min-w-0">
          <span className="flex items-center md:hidden dark:bg-white/90 dark:px-2 dark:py-0.5 dark:rounded-full">
            <Image
              src="/logo-maganghub.png"
              alt="Maganghub"
              width={110}
              height={30}
              className="h-5 w-auto"
            />
          </span>
          {dateLabel && (
            <p className="hidden md:block text-xs text-ink/50 truncate">{dateLabel}</p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {profile?.role === "user" && !hasSubmittedToday && (
            <span
              className="md:hidden w-2 h-2 rounded-full bg-rose-500 animate-pulse mr-1"
              title="Belum isi logbook hari ini"
            />
          )}
          {bellUserId && <NotificationBell userId={bellUserId} />}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors"
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Backdrop */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden={!open}
        className={`fixed inset-0 bg-black/40 z-40 md:hidden transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Slide Drawer */}
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 left-0 w-64 max-w-[85vw] bg-paper border-r border-black/[0.06] dark:border-white/[0.08] z-50 md:hidden flex flex-col transition-transform duration-200 ease-out ${
          open ? "translate-x-0 pointer-events-auto" : "-translate-x-full pointer-events-none"
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/[0.05] dark:bg-white/[0.1] flex items-center justify-center hover:bg-black/[0.1] dark:hover:bg-white/[0.16] transition-colors z-10"
          aria-label="Tutup menu"
        >
          <X size={16} />
        </button>
        <SidebarContent
          profile={profile}
          hasSubmittedToday={hasSubmittedToday}
          onNavigate={() => setOpen(false)}
        />
      </aside>
    </>
  );
}

export default function Sidebar({ profile }: { profile: SidebarProfile }) {
  return <DesktopSidebar profile={profile} />;
}