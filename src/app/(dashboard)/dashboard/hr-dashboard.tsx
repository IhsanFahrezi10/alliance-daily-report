"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  FileText,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  PieChart as PieIcon,
  Award,
  UserX,
  ChevronRight,
  Building2,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";

const shortDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const dayNumFmt = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  timeZone: "Asia/Jakarta",
});
const monthShortFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  timeZone: "Asia/Jakarta",
});

function parseDateSafe(dateStr: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
}

function formatDateSafe(dateStr: string): string {
  return shortDateFmt.format(parseDateSafe(dateStr));
}

type ThemePalette = {
  primary: string;
  accent: string;
  dept: string[];
};

function getThemePalette(theme: string, isDark: boolean): ThemePalette {
  switch (theme) {
    case "forest":
      return isDark
        ? {
            primary: "#34d399",
            accent: "#6ee7b7",
            dept: ["#34d399", "#2dd4bf", "#10b981", "#a3e635", "#5eead4", "#86efac"],
          }
        : {
            primary: "#2d6a4f",
            accent: "#38a169",
            dept: ["#2d6a4f", "#38a169", "#0d9488", "#52b788", "#14b8a6", "#74c69d"],
          };
    case "midnight":
      return {
        primary: "#a78bfa",
        accent: "#c4b5fd",
        dept: ["#a78bfa", "#c084fc", "#818cf8", "#e879f9", "#38bdf8", "#f472b6"],
      };
    case "sunset":
      return isDark
        ? {
            primary: "#fb923c",
            accent: "#fbbf24",
            dept: ["#fb923c", "#fbbf24", "#f97316", "#f472b6", "#fdba74", "#fcd34d"],
          }
        : {
            primary: "#c2410c",
            accent: "#f97316",
            dept: ["#c2410c", "#ea580c", "#f97316", "#f59e0b", "#ec4899", "#fb923c"],
          };
    case "sakura":
      return isDark
        ? {
            primary: "#f472b6",
            accent: "#f9a8d4",
            dept: ["#f472b6", "#e879f9", "#fb7185", "#c084fc", "#f9a8d4", "#fda4af"],
          }
        : {
            primary: "#db2777",
            accent: "#ec4899",
            dept: ["#db2777", "#ec4899", "#a855f7", "#f43f5e", "#f472b6", "#c084fc"],
          };
    default:
      return isDark
        ? {
            primary: "#3b82f6",
            accent: "#38bdf8",
            dept: ["#38bdf8", "#3b82f6", "#818cf8", "#60a5fa", "#22d3ee", "#93c5fd"],
          }
        : {
            primary: "#1b4f8a",
            accent: "#00aeef",
            dept: ["#1b4f8a", "#00aeef", "#3b82f6", "#6366f1", "#0ea5e9", "#60a5fa"],
          };
  }
}

type Stat = {
  totalLogbooks: number;
  totalInterns: number;
  totalReviewed: number;
  totalPending: number;
};

type TrendPoint = {
  tanggal: string;
  label: string;
  count: number;
};

type AttendanceStats = {
  present: number;
  excused: number;
  sick: number;
};

type DeptStat = {
  nama: string;
  count: number;
};

type InternStat = {
  user_id: string;
  nama: string;
  departemen: string;
  batch: number;
  logbook_count: number;
};

export default function HrDashboard({
  stats,
  thirtyDayChart,
  attendanceStats,
  deptStats,
  allInterns,
  recentReports,
}: {
  stats: Stat;
  thirtyDayChart: TrendPoint[];
  attendanceStats: AttendanceStats;
  deptStats: DeptStat[];
  allInterns: InternStat[];
  recentReports: Array<{
    id: string;
    tanggal: string;
    user_nama: string;
    departemen: string;
    is_reviewed: boolean;
  }>;
}) {
  const { mode, theme } = useTheme();
  const isDark = mode === "dark" || theme === "midnight";

  const chartColors = useMemo(() => {
    const palette = getThemePalette(theme, isDark);
    return {
      grid: isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
      tick: isDark ? "#94a3b8" : "#64748b",
      tooltipBg: isDark ? "rgba(16, 18, 30, 0.90)" : "rgba(255, 255, 255, 0.92)",
      tooltipBorder: isDark ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.92)",
      tooltipShadow: isDark
        ? "0 12px 30px -10px rgba(0,0,0,0.65)"
        : "0 12px 30px -10px rgba(15,23,42,0.18)",
      tooltipText: isDark ? "#f1f5f9" : "#0f172a",
      bar: palette.primary,
      areaStroke: isDark ? palette.accent : palette.primary,
      deptPalette: palette.dept,
    };
  }, [theme, isDark]);

  const attendanceData = useMemo(
    () =>
      [
        { name: "Hadir", value: attendanceStats.present, color: "#10b981" },
        { name: "Izin", value: attendanceStats.excused, color: "#f59e0b" },
        { name: "Sakit", value: attendanceStats.sick, color: "#ef4444" },
      ].filter((d) => d.value > 0),
    [attendanceStats]
  );

  const deptPieData = useMemo(
    () =>
      deptStats.slice(0, 6).map((d, i) => ({
        name: d.nama,
        value: d.count,
        color: chartColors.deptPalette[i % chartColors.deptPalette.length],
      })),
    [deptStats, chartColors.deptPalette]
  );

  const topForChart = useMemo(
    () =>
      allInterns.slice(0, 10).map((i) => ({
        name: i.nama.length > 15 ? i.nama.slice(0, 15) + "…" : i.nama,
        fullName: i.nama,
        count: i.logbook_count,
      })),
    [allInterns]
  );

  const maxLogbook = useMemo(
    () => Math.max(...allInterns.map((i) => i.logbook_count), 1),
    [allInterns]
  );

  const inactiveInterns = useMemo(
    () => allInterns.filter((i) => i.logbook_count === 0),
    [allInterns]
  );

  const thirtyDayTotal = useMemo(
    () => thirtyDayChart.reduce((s, d) => s + d.count, 0),
    [thirtyDayChart]
  );

  const reviewRate =
    stats.totalLogbooks > 0 ? Math.round((stats.totalReviewed / stats.totalLogbooks) * 100) : 0;

  const tooltipStyle = useMemo(
    () => ({
      backgroundColor: chartColors.tooltipBg,
      border: `1px solid ${chartColors.tooltipBorder}`,
      borderRadius: "14px",
      boxShadow: chartColors.tooltipShadow,
      backdropFilter: "blur(16px)",
      WebkitBackdropFilter: "blur(16px)",
      fontSize: 12,
      color: chartColors.tooltipText,
      padding: "8px 12px",
    }),
    [chartColors]
  );

  return (
    <div className="space-y-4">
      {/* HEADER COMPACT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Dashboard HR
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
              Analytics
            </span>
          </div>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
            Pantau progres, kehadiran, dan review logbook seluruh peserta magang.
          </p>
        </div>

        <Link
          href="/reviews"
          className="liquid-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-sm font-medium shrink-0 w-full sm:w-auto"
        >
          <span>Mulai review</span>
          <ArrowUpRight size={15} />
        </Link>
      </div>

      {/* KPI ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="liquid-card p-4 flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">Total logbook</p>
            <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink tabular-nums leading-none mt-1.5">
              {stats.totalLogbooks}
            </p>
            <p className="text-[11px] text-ink-muted mt-1 tabular-nums truncate">
              {thirtyDayTotal} dlm 30 hari
            </p>
          </div>
          <span className="w-9 h-9 rounded-xl bg-brand-primary/12 text-brand-primary flex items-center justify-center shrink-0">
            <FileText size={16} />
          </span>
        </div>

        <div className="liquid-card p-4 flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">Total intern</p>
            <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink tabular-nums leading-none mt-1.5">
              {stats.totalInterns}
            </p>
            <p className="text-[11px] text-ink-muted mt-1 tabular-nums truncate">
              {deptStats.length} dept aktif
            </p>
          </div>
          <span className="w-9 h-9 rounded-xl bg-brand-accent/15 text-brand-primary dark:text-brand-accent flex items-center justify-center shrink-0">
            <Users size={16} />
          </span>
        </div>

        <div className="liquid-card p-4 flex items-center justify-between gap-3 relative overflow-hidden min-w-0">
          <div
            className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, transparent 70%)",
            }}
          />
          <div className="relative min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">Sudah ditinjau</p>
            <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-green-700 tabular-nums leading-none mt-1.5">
              {stats.totalReviewed}
            </p>
            <p className="text-[11px] text-ink-muted mt-1 tabular-nums">{reviewRate}% selesai</p>
          </div>
          <span className="relative w-9 h-9 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
            <CheckCircle2 size={16} />
          </span>
        </div>

        <div className="liquid-card p-4 flex items-center justify-between gap-3 relative overflow-hidden min-w-0">
          <div
            className="pointer-events-none absolute -top-8 -right-8 w-24 h-24 rounded-full"
            style={{
              background: "radial-gradient(circle, rgba(249, 115, 22, 0.16) 0%, transparent 70%)",
            }}
          />
          <div className="relative min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">Belum ditinjau</p>
            <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-orange-700 tabular-nums leading-none mt-1.5">
              {stats.totalPending}
            </p>
            <p className="text-[11px] text-ink-muted mt-1 truncate">Menunggu review</p>
          </div>
          <span className="relative w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <Clock size={16} />
          </span>
        </div>
      </div>

      {/* SLIM INACTIVE WARNING */}
      {inactiveInterns.length > 0 && (
        <div className="liquid-card px-4 py-2.5 flex items-center gap-3 relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-orange-500"
            aria-hidden="true"
          />
          <span className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
            <UserX size={15} />
          </span>
          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-xs font-semibold text-orange-800 shrink-0">
              {inactiveInterns.length} intern belum pernah isi logbook:
            </p>
            <div className="flex flex-wrap gap-1">
              {inactiveInterns.map((intern) => (
                <span
                  key={intern.user_id}
                  className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-orange-50 text-orange-700"
                >
                  {intern.nama}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ROW 2: TREN 30 HARI (8) + KEHADIRAN (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <section className="liquid-card lg:col-span-8 p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <TrendingUp size={15} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink">Tren 30 hari terakhir</h2>
                <p className="text-[11px] text-ink-muted">Jumlah logbook masuk per hari</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-ink/[0.04] text-[11px] font-medium text-ink/75 tabular-nums">
              Total {thirtyDayTotal}
            </span>
          </div>

          <ResponsiveContainer width="100%" height={235} minWidth={0}>
            <AreaChart data={thirtyDayChart} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={chartColors.areaStroke} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={chartColors.areaStroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: chartColors.tick }}
                tickLine={false}
                axisLine={false}
                interval={4}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10, fill: chartColors.tick }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ fontWeight: 600, color: chartColors.tooltipText, marginBottom: 2 }}
                itemStyle={{ color: chartColors.tooltipText }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke={chartColors.areaStroke}
                strokeWidth={2.5}
                fill="url(#areaGradient)"
                name="Logbook"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section className="liquid-card lg:col-span-4 p-4 sm:p-5 space-y-3 min-w-0 flex flex-col">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <PieIcon size={15} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Kehadiran</h2>
              <p className="text-[11px] text-ink-muted">Proporsi status seluruh logbook</p>
            </div>
          </div>

          {attendanceData.length > 0 ? (
            <div className="flex-1 flex items-center">
              <ResponsiveContainer width="100%" height={235} minWidth={0}>
                <PieChart>
                  <Pie
                    data={attendanceData}
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {attendanceData.map((d, i) => (
                      <Cell key={`cell-${i}`} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    wrapperStyle={{ fontSize: 12, color: chartColors.tooltipText }}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-center text-sm text-ink-muted py-12 my-auto">Belum ada data kehadiran</p>
          )}
        </section>
      </div>

      {/* ROW 3: DISTRIBUSI DEPARTEMEN (5) + TOP 10 INTERN (7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <section className="liquid-card lg:col-span-5 p-4 sm:p-5 space-y-3 min-w-0 flex flex-col">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <Building2 size={15} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Distribusi departemen</h2>
              <p className="text-[11px] text-ink-muted">Kontribusi logbook per unit</p>
            </div>
          </div>

          {deptPieData.length > 0 ? (
            <div className="flex-1 flex items-center">
              <ResponsiveContainer width="100%" height={255} minWidth={0}>
                <PieChart>
                  <Pie
                    data={deptPieData}
                    cx="50%"
                    cy="45%"
                    innerRadius={54}
                    outerRadius={82}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                    isAnimationActive={false}
                  >
                    {deptPieData.map((d, i) => (
                      <Cell key={`cell-${i}`} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    wrapperStyle={{ fontSize: 11, color: chartColors.tooltipText }}
                    iconType="circle"
                    iconSize={7}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-center text-sm text-ink-muted py-12 my-auto">Belum ada data departemen</p>
          )}
        </section>

        <section className="liquid-card lg:col-span-7 p-4 sm:p-5 space-y-3 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <Award size={15} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-ink">Top 10 intern</h2>
              <p className="text-[11px] text-ink-muted">Pengisian logbook terbanyak</p>
            </div>
          </div>

          {topForChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={255} minWidth={0}>
              <BarChart data={topForChart} layout="vertical" margin={{ top: 4, left: 0, right: 16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: chartColors.tick }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={108}
                  tick={{ fontSize: 11, fill: chartColors.tick }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(label, payload) => {
                    const first = Array.isArray(payload)
                      ? (payload[0] as { payload?: { fullName?: string } } | undefined)
                      : undefined;
                    return first?.payload?.fullName || String(label ?? "");
                  }}
                  labelStyle={{ fontWeight: 600, color: chartColors.tooltipText, marginBottom: 2 }}
                  itemStyle={{ color: chartColors.tooltipText }}
                />
                <Bar
                  dataKey="count"
                  fill={chartColors.bar}
                  radius={[0, 8, 8, 0]}
                  name="Logbook"
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-center text-sm text-ink-muted py-12">Belum ada data</p>
          )}
        </section>
      </div>

      {/* ROW 4: SEMUA INTERN (6) + 10 LOGBOOK TERBARU (6) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
        <section className="liquid-card lg:col-span-6 p-4 sm:p-5 flex flex-col gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ink/10 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <Users size={14} />
              </span>
              <h2 className="text-sm font-semibold text-ink">Semua intern</h2>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-ink/[0.04] text-[11px] font-medium text-ink/70 tabular-nums">
              {allInterns.length} intern
            </span>
          </div>

          {allInterns.length > 0 ? (
            <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
              {allInterns.map((intern, idx) => {
                const percentage = Math.round((intern.logbook_count / maxLogbook) * 100);
                const isInactive = intern.logbook_count === 0;
                const isTopThree = idx < 3 && !isInactive;
                return (
                  <div
                    key={intern.user_id}
                    className="p-2 rounded-2xl hover:bg-ink/[0.03] transition-colors flex items-center gap-3"
                  >
                    <span
                      className={`w-6.5 h-6.5 rounded-lg text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                        isTopThree
                          ? "bg-brand-primary text-white"
                          : "bg-ink/[0.05] text-ink/60"
                      }`}
                    >
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="text-[13px] font-medium text-ink truncate">{intern.nama}</p>
                          <span className="text-[10px] text-ink-muted truncate hidden sm:inline">
                            {intern.departemen}
                          </span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary shrink-0 tabular-nums">
                            B{intern.batch}
                          </span>
                        </div>
                        <p
                          className={`text-[13px] font-semibold tabular-nums shrink-0 ${
                            isInactive ? "text-red-500" : "text-brand-primary"
                          }`}
                        >
                          {intern.logbook_count}
                        </p>
                      </div>

                      <div className="h-1.5 w-full bg-ink/[0.06] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isInactive ? "bg-red-500/45" : "bg-brand-primary"
                          }`}
                          style={{ width: `${Math.max(percentage, 3)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-sm text-ink-muted py-10 my-auto">Belum ada intern</p>
          )}
        </section>

        <section className="liquid-card lg:col-span-6 p-4 sm:p-5 flex flex-col gap-3 min-w-0">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ink/10 shrink-0">
            <h2 className="text-sm font-semibold text-ink">10 logbook terbaru</h2>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline shrink-0"
            >
              <span>Lihat semua</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {recentReports.length > 0 ? (
            <div className="space-y-0.5 max-h-[380px] overflow-y-auto pr-1">
              {recentReports.map((r) => {
                const dt = parseDateSafe(r.tanggal);
                return (
                  <Link
                    key={r.id}
                    href={`/report/${r.id}`}
                    className="p-2 rounded-2xl flex items-center justify-between gap-2.5 hover:bg-ink/[0.04] transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex flex-col items-center justify-center shrink-0 leading-none">
                        <span className="text-xs font-semibold tabular-nums">
                          {dayNumFmt.format(dt)}
                        </span>
                        <span className="text-[10px] opacity-80 mt-0.5">
                          {monthShortFmt.format(dt)}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-medium text-ink truncate">
                          {r.user_nama}
                        </p>
                        <p className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                          <span>{formatDateSafe(r.tanggal)}</span>
                          <span className="opacity-40">·</span>
                          <span className="truncate">{r.departemen}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {r.is_reviewed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-50 text-green-700">
                          <CheckCircle2 size={11} />
                          <span className="hidden sm:inline">Ditinjau</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-50 text-orange-700">
                          <Clock size={11} />
                          <span className="hidden sm:inline">Belum</span>
                        </span>
                      )}
                      <ChevronRight
                        size={14}
                        className="text-ink/30 group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-sm text-ink-muted py-10 my-auto">Belum ada logbook</p>
          )}
        </section>
      </div>
    </div>
  );
}