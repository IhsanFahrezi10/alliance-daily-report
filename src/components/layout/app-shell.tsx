"use client";

import { useEffect, useRef, useState } from "react";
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
  CalendarDays,
  CalendarRange,
  Trash2,
  CheckCheck,
  Bell,
  History,
  MessagesSquare,
  Plus,
  ChevronDown,
  LayoutGrid,
  X,
  type LucideIcon,
} from "lucide-react";
import NotificationBell from "./notification-bell";

export type ShellProfile = {
  id?: string;
  nama?: string;
  role?: string;
  avatar_url?: string | null;
  departemen?: { nama?: string | null } | { nama?: string | null }[] | null;
} | null;

type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  liveDot?: boolean;
  alert?: boolean;
  excludePrefix?: string;
};

type SecondaryGroup = {
  title: string;
  items: NavItem[];
};

function isRouteActive(pathname: string, item: NavItem): boolean {
  const matchesBase = pathname === item.href || pathname.startsWith(item.href + "/");
  if (!matchesBase) return false;
  if (item.excludePrefix) {
    if (pathname === item.excludePrefix || pathname.startsWith(item.excludePrefix + "/")) {
      return false;
    }
  }
  return true;
}

function getDeptName(profile: ShellProfile): string | null {
  if (!profile?.departemen) return null;
  if (Array.isArray(profile.departemen)) {
    return profile.departemen[0]?.nama ?? null;
  }
  return profile.departemen.nama ?? null;
}

function buildNav(role: string | undefined, showReminderDot: boolean) {
  const isHr = role === "hr_approver";
  const isStaff = role === "admin" || role === "super_admin";

  if (isHr) {
    return {
      primary: [
        { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: Home },
        { href: "/reviews", label: "Review Logbook", shortLabel: "Review", icon: CheckCheck },
      ] as NavItem[],
      secondary: [] as SecondaryGroup[],
      isHr: true,
    };
  }

  const primary: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", shortLabel: "Home", icon: Home },
    {
      href: "/report",
      label: "Logbook",
      shortLabel: "Logbook",
      icon: FileText,
      alert: showReminderDot,
      excludePrefix: "/report/calendar",
    },
    { href: "/chat", label: "Chat", shortLabel: "Chat", icon: MessagesSquare, liveDot: true },
    { href: "/recap", label: "Rekap", shortLabel: "Rekap", icon: CalendarRange },
  ];

  const secondary: SecondaryGroup[] = [
    {
      title: "Aktivitas",
      items: [
        { href: "/report/calendar", label: "Kalender Logbook", icon: CalendarDays },
        { href: "/trash", label: "Sampah", icon: Trash2 },
      ],
    },
  ];

  if (isStaff) {
    const adminItems: NavItem[] = [
      { href: "/reports", label: "Semua Logbook", icon: Users },
      { href: "/reminder", label: "Reminder", icon: Bell },
      { href: "/audit", label: "Audit Log", icon: History },
    ];
    if (role === "super_admin") {
      adminItems.push({ href: "/users", label: "Kelola User", icon: Settings });
    }
    secondary.push({ title: "Manajemen", items: adminItems });
  }

  return { primary, secondary, isHr: false };
}

function AvatarCircle({
  profile,
  sizeClass = "w-8 h-8",
}: {
  profile: ShellProfile;
  sizeClass?: string;
}) {
  const initial = profile?.nama?.charAt(0)?.toUpperCase() || "U";
  if (profile?.avatar_url) {
    return (
      <span
        className={`${sizeClass} rounded-full overflow-hidden shrink-0 block border border-ink/10`}
      >
        <img
          src={profile.avatar_url}
          alt={profile.nama || "Avatar"}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className={`${sizeClass} rounded-full bg-brand-primary text-white text-xs font-semibold flex items-center justify-center shrink-0`}
    >
      {initial}
    </span>
  );
}

function BrandLogosFooter() {
  return (
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 mt-1 border-t border-ink/10">
      <div className="flex items-center gap-2 dark:bg-white/95 dark:px-2.5 dark:py-1 dark:rounded-full">
        <Image
          src="/logo-alliance.png"
          alt="Alliance World"
          width={80}
          height={22}
          className="h-4 w-auto opacity-85"
        />
        <span className="h-3 w-px bg-black/20" />
        <Image
          src="/logo-kemnaker.png"
          alt="Kemnaker"
          width={64}
          height={18}
          className="h-3.5 w-auto opacity-85"
        />
      </div>
      <span className="rounded-md bg-ink/[0.04] px-1.5 py-0.5 text-[10px] font-mono text-ink-muted tabular-nums">
        v1.5
      </span>
    </div>
  );
}

export function TopNavBar({
  profile,
  hasSubmittedToday,
  dateLabel,
  userId,
}: {
  profile: ShellProfile;
  hasSubmittedToday?: boolean;
  dateLabel?: string;
  userId?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const showReminderDot = profile?.role === "user" && !hasSubmittedToday;
  const { primary, secondary, isHr } = buildNav(profile?.role, showReminderDot);
  const bellUserId = userId || profile?.id;
  const deptName = getDeptName(profile);

  const secondaryActive = secondary.some((g) =>
    g.items.some((item) => isRouteActive(pathname, item))
  );

  useEffect(() => {
    if (!moreOpen && !profileOpen) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleKey);
    };
  }, [moreOpen, profileOpen]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setProfileOpen(false);
    router.push("/login");
    router.refresh();
  };

  return (
    <>
      {/* Desktop: 3-Island Floating Clean Liquid Glass Top Pill */}
      <header className="hidden md:flex sticky top-3 z-30 w-full px-4 sm:px-6 pointer-events-none shrink-0">
        <div className="max-w-7xl w-full mx-auto flex items-center justify-between gap-3 pointer-events-auto">
          {/* Island 1: Brand */}
          <Link
            href="/dashboard"
            className="liquid-pill h-12 px-4 rounded-full flex items-center gap-2 shrink-0 transition-colors"
          >
            <span className="flex items-center dark:bg-white/95 dark:px-2.5 dark:py-0.5 dark:rounded-full">
              <Image
                src="/logo-maganghub.png"
                alt="Maganghub"
                width={116}
                height={32}
                priority
                className="h-5 w-auto"
              />
            </span>
          </Link>

          {/* Island 2: Navigation Capsule */}
          <nav
            aria-label="Navigasi utama"
            className="liquid-pill h-12 p-1.5 rounded-full flex items-center gap-0.5"
          >
            {primary.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative h-9 px-3 lg:px-3.5 rounded-full border flex items-center gap-1.5 text-[13px] whitespace-nowrap transition-colors ${
                    active
                      ? "liquid-nav-active text-ink font-medium"
                      : "border-transparent text-ink-muted hover:text-ink hover:bg-ink/[0.04]"
                  }`}
                >
                  <Icon
                    size={14}
                    strokeWidth={active ? 2 : 1.75}
                    className={`hidden lg:block shrink-0 ${active ? "text-brand-primary" : ""}`}
                  />
                  <span>{item.label}</span>
                  {item.alert && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"
                      title="Belum isi logbook hari ini"
                    />
                  )}
                  {item.liveDot && !item.alert && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                      title="Chat live"
                    />
                  )}
                </Link>
              );
            })}

            {secondary.length > 0 && (
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen((v) => !v);
                    setProfileOpen(false);
                  }}
                  aria-expanded={moreOpen}
                  className={`h-9 px-3 rounded-full border flex items-center gap-1 text-[13px] whitespace-nowrap transition-colors ${
                    moreOpen || secondaryActive
                      ? "liquid-nav-active text-ink font-medium"
                      : "border-transparent text-ink-muted hover:text-ink hover:bg-ink/[0.04]"
                  }`}
                >
                  <span>Lainnya</span>
                  <ChevronDown
                    size={13}
                    className={`transition-transform duration-150 ${moreOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {moreOpen && (
                  <div
                    className="liquid-popover absolute right-0 top-full mt-2.5 w-60 rounded-2xl p-1.5 z-50 origin-top-right"
                    style={{ animation: "dropdown-in 0.14s ease-out" }}
                  >
                    {secondary.map((group, gIdx) => (
                      <div
                        key={group.title}
                        className={gIdx > 0 ? "mt-1.5 pt-1.5 border-t border-ink/10" : ""}
                      >
                        <p className="px-2.5 pt-1 pb-1 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                          {group.title}
                        </p>
                        <div className="space-y-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const active = isRouteActive(pathname, item);
                            return (
                              <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMoreOpen(false)}
                                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition-colors ${
                                  active
                                    ? "bg-brand-primary/10 text-brand-primary font-medium"
                                    : "text-ink/80 hover:bg-ink/[0.04]"
                                }`}
                              >
                                <Icon size={14} strokeWidth={1.75} className="shrink-0" />
                                <span className="truncate">{item.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <BrandLogosFooter />
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Island 3: Action + Notification + Profile */}
          <div className="liquid-pill h-12 px-1.5 rounded-full flex items-center gap-1 shrink-0">
            {!isHr && (
              <Link
                href="/report/new"
                className="liquid-btn-primary h-9 px-3 xl:px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap"
                title="Buat logbook baru"
                aria-label="Buat logbook baru"
              >
                <Plus size={15} strokeWidth={2.2} />
                <span className="hidden xl:inline">Logbook</span>
              </Link>
            )}

            {bellUserId && <NotificationBell userId={bellUserId} />}

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setMoreOpen(false);
                }}
                aria-label="Menu akun"
                aria-expanded={profileOpen}
                className="p-0.5 rounded-full hover:bg-ink/[0.05] transition-colors flex items-center"
              >
                <AvatarCircle profile={profile} sizeClass="w-8 h-8" />
              </button>

              {profileOpen && (
                <div
                  className="liquid-popover absolute right-0 top-full mt-2.5 w-60 rounded-2xl p-1.5 z-50 origin-top-right"
                  style={{ animation: "dropdown-in 0.14s ease-out" }}
                >
                  <div className="px-2.5 py-2 flex items-center gap-2.5">
                    <AvatarCircle profile={profile} sizeClass="w-9 h-9" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink truncate leading-tight">
                        {profile?.nama || "User"}
                      </p>
                      <p className="text-[11px] text-ink-muted truncate capitalize mt-0.5">
                        {profile?.role?.replaceAll("_", " ") || "user"}
                        {deptName ? ` · ${deptName}` : ""}
                      </p>
                    </div>
                  </div>

                  {dateLabel && (
                    <p className="px-2.5 pb-2 text-[11px] text-ink-muted border-b border-ink/10">
                      {dateLabel}
                    </p>
                  )}

                  <div className="mt-1 space-y-0.5">
                    <Link
                      href="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] text-ink/85 hover:bg-ink/[0.04] transition-colors"
                    >
                      <User size={14} strokeWidth={1.75} />
                      <span>Profil & Tema</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] text-red-600 dark:text-red-400 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={14} strokeWidth={1.75} />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile: Floating Clean Liquid Glass Top Pill */}
      <header className="flex md:hidden sticky top-2.5 z-30 w-full px-3 pt-0.5 pb-0.5 shrink-0">
        <div className="liquid-pill w-full h-12 px-3 rounded-full flex items-center justify-between gap-2">
          <Link href="/dashboard" className="flex items-center shrink-0">
            <span className="flex items-center dark:bg-white/95 dark:px-2 dark:py-0.5 dark:rounded-full">
              <Image
                src="/logo-maganghub.png"
                alt="Maganghub"
                width={108}
                height={30}
                priority
                className="h-5 w-auto"
              />
            </span>
          </Link>

          <div className="flex items-center gap-1 shrink-0">
            {showReminderDot && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-rose-500 mr-1"
                title="Belum isi logbook hari ini"
              />
            )}
            {bellUserId && <NotificationBell userId={bellUserId} />}
            <Link href="/profile" className="p-0.5 rounded-full" aria-label="Profil saya">
              <AvatarCircle profile={profile} sizeClass="w-8 h-8" />
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function MobileBottomDock({
  profile,
  hasSubmittedToday,
}: {
  profile: ShellProfile;
  hasSubmittedToday?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sheetOpen, setSheetOpen] = useState(false);

  const showReminderDot = profile?.role === "user" && !hasSubmittedToday;
  const { secondary, isHr } = buildNav(profile?.role, showReminderDot);
  const deptName = getDeptName(profile);

  useEffect(() => {
    if (!sheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setSheetOpen(false);
    router.push("/login");
    router.refresh();
  };

  const dockItemClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 h-12 rounded-full border px-1 transition-colors ${
      active
        ? "liquid-nav-active text-brand-primary font-medium"
        : "border-transparent text-ink-muted hover:text-ink"
    }`;

  return (
    <>
      {/* Floating Liquid Glass Bottom Capsule Dock */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed md:hidden inset-x-0 bottom-0 z-40 px-3 pointer-events-none"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div
          className={`liquid-dock max-w-md mx-auto h-[60px] px-2 rounded-full grid ${
            isHr ? "grid-cols-4" : "grid-cols-5"
          } items-center gap-1 pointer-events-auto`}
        >
          <Link
            href="/dashboard"
            className={dockItemClass(pathname === "/dashboard" || pathname.startsWith("/dashboard/"))}
          >
            <Home size={18} strokeWidth={pathname === "/dashboard" ? 2.1 : 1.75} />
            <span className="text-[10px] leading-none">Home</span>
          </Link>

          {isHr ? (
            <>
              <Link
                href="/reviews"
                className={dockItemClass(pathname === "/reviews" || pathname.startsWith("/reviews/"))}
              >
                <CheckCheck size={18} strokeWidth={pathname.startsWith("/reviews") ? 2.1 : 1.75} />
                <span className="text-[10px] leading-none">Review</span>
              </Link>
              <Link
                href="/profile"
                className={dockItemClass(pathname === "/profile" || pathname.startsWith("/profile/"))}
              >
                <User size={18} strokeWidth={pathname.startsWith("/profile") ? 2.1 : 1.75} />
                <span className="text-[10px] leading-none">Profil</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/report"
                className={dockItemClass(
                  (pathname === "/report" || pathname.startsWith("/report/")) &&
                    !pathname.startsWith("/report/calendar") &&
                    !pathname.startsWith("/report/new")
                )}
              >
                <span className="relative">
                  <FileText size={18} strokeWidth={pathname === "/report" ? 2.1 : 1.75} />
                  {showReminderDot && (
                    <span className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-rose-500" />
                  )}
                </span>
                <span className="text-[10px] leading-none">Logbook</span>
              </Link>

              {/* Center Primary + Action */}
              <div className="flex items-center justify-center">
                <Link
                  href="/report/new"
                  aria-label="Buat logbook baru"
                  className="liquid-btn-primary w-11 h-11 rounded-full flex items-center justify-center"
                >
                  <Plus size={21} strokeWidth={2.25} />
                </Link>
              </div>

              <Link
                href="/chat"
                className={dockItemClass(pathname === "/chat" || pathname.startsWith("/chat/"))}
              >
                <span className="relative">
                  <MessagesSquare size={18} strokeWidth={pathname.startsWith("/chat") ? 2.1 : 1.75} />
                  <span className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </span>
                <span className="text-[10px] leading-none">Chat</span>
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={dockItemClass(sheetOpen)}
            aria-label="Menu lainnya"
          >
            <LayoutGrid size={18} strokeWidth={1.75} />
            <span className="text-[10px] leading-none">Menu</span>
          </button>
        </div>
      </nav>

      {/* Slide-Up Frosted Glass Sheet */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Menu lainnya"
        >
          <div onClick={() => setSheetOpen(false)} className="absolute inset-0 bg-black/40" />

          <div
            className="liquid-popover relative mx-3 rounded-2xl p-4 max-h-[82vh] overflow-y-auto"
            style={{
              animation: "sheet-up 0.16s ease-out",
              marginBottom: "max(0.75rem, env(safe-area-inset-bottom))",
            }}
          >
            <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-ink/10">
              <div className="flex items-center gap-3 min-w-0">
                <AvatarCircle profile={profile} sizeClass="w-10 h-10" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">
                    {profile?.nama || "User"}
                  </p>
                  <p className="text-xs text-ink-muted truncate capitalize">
                    {profile?.role?.replaceAll("_", " ") || "user"}
                    {deptName ? ` · ${deptName}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-ink/[0.05] flex items-center justify-center shrink-0"
                aria-label="Tutup menu"
              >
                <X size={16} />
              </button>
            </div>

            {!isHr && (
              <div className="grid grid-cols-2 gap-2 mb-3">
                <Link
                  href="/recap"
                  onClick={() => setSheetOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-[13px] font-medium transition-colors ${
                    pathname.startsWith("/recap")
                      ? "bg-brand-primary/10 border-brand-primary/25 text-brand-primary"
                      : "bg-ink/[0.03] border-ink/10 text-ink/85"
                  }`}
                >
                  <CalendarRange size={15} />
                  <span>Rekap</span>
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setSheetOpen(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-[13px] font-medium transition-colors ${
                    pathname.startsWith("/profile")
                      ? "bg-brand-primary/10 border-brand-primary/25 text-brand-primary"
                      : "bg-ink/[0.03] border-ink/10 text-ink/85"
                  }`}
                >
                  <User size={15} />
                  <span>Profil & Tema</span>
                </Link>
              </div>
            )}

            {secondary.map((group) => (
              <div key={group.title} className="mb-3">
                <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-ink-muted">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(pathname, item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSheetOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] transition-colors ${
                          active
                            ? "bg-brand-primary/10 text-brand-primary font-medium"
                            : "text-ink/85 hover:bg-ink/[0.04]"
                        }`}
                      >
                        <Icon size={15} strokeWidth={1.75} />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-medium text-red-600 dark:text-red-400 bg-red-50 hover:opacity-90 transition-opacity mb-2"
            >
              <LogOut size={15} />
              <span>Keluar</span>
            </button>

            <BrandLogosFooter />
          </div>
        </div>
      )}
    </>
  );
}