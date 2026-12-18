import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  MessagesSquare,
  PenLine,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import HrDashboard from "./hr-dashboard";

const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const longDateFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const weekdayFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  timeZone: "Asia/Jakarta",
});
const shortDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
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
const monthLongFmt = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  timeZone: "Asia/Jakarta",
});

function parseDateSafe(dateStr: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
}

function getAttendanceMeta(attendance?: string | null) {
  if (attendance === "Excused") {
    return { label: "Izin", dot: "bg-orange-500", pill: "bg-orange-50 text-orange-700" };
  }
  if (attendance === "Sick") {
    return { label: "Sakit", dot: "bg-red-500", pill: "bg-red-50 text-red-600" };
  }
  return { label: "Hadir", dot: "bg-green-500", pill: "bg-green-50 text-green-700" };
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const now = new Date();
  const today = keyFmt.format(now);
  const monthStart = `${today.slice(0, 7)}-01`;

  // Ambil profil user dulu supaya tahu role
  const { data: myProfile } = (await supabase
    .from("profiles")
    .select("role, nama, departemen:departemen_id (nama)")
    .eq("id", user.id)
    .single()) as {
    data: {
      role?: string;
      nama?: string;
      departemen?: { nama?: string } | Array<{ nama?: string }> | null;
    } | null;
  };

  // ============ HR APPROVER -> ANALYTICS ============
  if (myProfile?.role === "hr_approver") {
    const [{ data: reportsRaw }, { data: profiles }, { data: departemenList }] = await Promise.all([
      supabase
        .from("reports")
        .select("id, tanggal, user_id, attendance, report_reviews(id)")
        .is("deleted_at", null),
      supabase.from("profiles").select("id, nama, role, departemen_id, batch"),
      supabase.from("departemen").select("id, nama"),
    ]);

    const profileMap = new Map<
      string,
      { id: string; nama: string; role: string; departemen_id: string | null; batch: number | null }
    >();
    profiles?.forEach((p) => profileMap.set(p.id, p));

    const departemenMap = new Map<string, string>();
    departemenList?.forEach((d) => departemenMap.set(d.id, d.nama));

    const reports = (reportsRaw || []).map((r: any) => {
      const prof = profileMap.get(r.user_id);
      const review = Array.isArray(r.report_reviews) ? r.report_reviews[0] : r.report_reviews;
      return {
        id: r.id as string,
        tanggal: r.tanggal as string,
        user_id: r.user_id as string,
        attendance: (r.attendance || "Present") as string,
        user_nama: prof?.nama || "—",
        departemen: prof?.departemen_id ? departemenMap.get(prof.departemen_id) || "—" : "—",
        batch: prof?.batch || 1,
        is_reviewed: !!review,
      };
    });

    // Satu pass O(N) buat hitung semua statistik
    let totalReviewed = 0;
    const attendanceStats = { present: 0, excused: 0, sick: 0 };
    const dayCountMap = new Map<string, number>();
    const countPerUser = new Map<
      string,
      { nama: string; departemen: string; batch: number; count: number }
    >();
    const countPerDept = new Map<string, number>();

    for (const r of reports) {
      if (r.is_reviewed) totalReviewed++;
      if (r.attendance === "Excused") attendanceStats.excused++;
      else if (r.attendance === "Sick") attendanceStats.sick++;
      else attendanceStats.present++;

      dayCountMap.set(r.tanggal, (dayCountMap.get(r.tanggal) || 0) + 1);

      const existing = countPerUser.get(r.user_id);
      if (existing) {
        existing.count++;
      } else {
        countPerUser.set(r.user_id, {
          nama: r.user_nama,
          departemen: r.departemen,
          batch: r.batch,
          count: 1,
        });
      }

      if (r.departemen !== "—") {
        countPerDept.set(r.departemen, (countPerDept.get(r.departemen) || 0) + 1);
      }
    }

    const totalLogbooks = reports.length;
    const totalInterns = profiles?.filter((p) => p.role === "user").length || 0;
    const totalPending = totalLogbooks - totalReviewed;

    // Chart 30 hari terakhir (WIB-safe)
    const [y, m, d] = today.split("-").map(Number);
    const todayUtcNoon = Date.UTC(y, m - 1, d, 12, 0, 0);
    const thirtyDayChart = Array.from({ length: 30 }, (_, idx) => {
      const dt = new Date(todayUtcNoon - (29 - idx) * 86_400_000);
      const key = keyFmt.format(dt);
      return {
        tanggal: key,
        label: shortDateFmt.format(dt),
        count: dayCountMap.get(key) || 0,
      };
    });

    const allInternsFromReports = Array.from(countPerUser.entries()).map(([user_id, v]) => ({
      user_id,
      nama: v.nama,
      departemen: v.departemen,
      batch: v.batch,
      logbook_count: v.count,
    }));

    const internsWithZero = (profiles || [])
      .filter((p) => p.role === "user" && !countPerUser.has(p.id))
      .map((p) => ({
        user_id: p.id,
        nama: p.nama,
        departemen: p.departemen_id ? departemenMap.get(p.departemen_id) || "—" : "—",
        batch: p.batch || 1,
        logbook_count: 0,
      }));

    const allInterns = [...allInternsFromReports, ...internsWithZero].sort(
      (a, b) => b.logbook_count - a.logbook_count
    );

    const deptStats = Array.from(countPerDept.entries())
      .map(([nama, count]) => ({ nama, count }))
      .sort((a, b) => b.count - a.count);

    const recentReports = [...reports]
      .sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1))
      .slice(0, 10);

    return (
      <HrDashboard
        stats={{
          totalLogbooks,
          totalInterns,
          totalReviewed,
          totalPending,
        }}
        thirtyDayChart={thirtyDayChart}
        attendanceStats={attendanceStats}
        deptStats={deptStats}
        allInterns={allInterns}
        recentReports={recentReports}
      />
    );
  }

  // ============ USER / ADMIN -> BENTO 2-KOLOM RAPAT ============
  const [
    { data: todayReport },
    { count: totalReports },
    { count: monthReports },
    { data: recent },
  ] = await Promise.all([
    supabase
      .from("reports")
      .select("id")
      .eq("user_id", user.id)
      .eq("tanggal", today)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("deleted_at", null),
    supabase
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .gte("tanggal", monthStart),
    supabase
      .from("reports")
      .select("id, tanggal, attendance, report_activities(id)")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .order("tanggal", { ascending: false })
      .limit(6),
  ]);

  const deptObj = Array.isArray(myProfile?.departemen)
    ? myProfile?.departemen[0]
    : myProfile?.departemen;
  const firstName = myProfile?.nama?.split(" ")[0] || "Kamu";
  const tanggalHariIni = longDateFmt.format(now);
  const currentMonthLabel = monthLongFmt.format(now);
  const role = myProfile?.role || "user";
  const isStaff = role === "admin" || role === "super_admin";
  const canChat = ["user", "super_admin", "admin"].includes(role);
  const totalCount = totalReports ?? 0;
  const monthCount = monthReports ?? 0;

  return (
    <div className="space-y-4">
      {/* GREETING COMPACT */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
            Hai, {firstName}
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{tanggalHariIni}</p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 rounded-full bg-ink/[0.04] border border-ink/10 text-xs text-ink/75 max-w-full">
          <Building2 size={13} className="text-brand-primary shrink-0" />
          <span className="truncate font-medium">{deptObj?.nama || "Departemen belum diatur"}</span>
        </div>
      </div>

      {/* MAIN 12-COL BENTO: KIRI AKSI & METRIK, KANAN LOGBOOK TERAKHIR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-7 flex flex-col gap-3.5 min-w-0">
          {/* Card 1: Status Hari Ini */}
          <div className="liquid-card p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4">
            <div
              className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full"
              style={{
                background: todayReport
                  ? "radial-gradient(circle, rgba(34, 197, 94, 0.16) 0%, transparent 70%)"
                  : "radial-gradient(circle, color-mix(in srgb, var(--color-brand-accent) 22%, transparent) 0%, transparent 70%)",
              }}
            />

            <div className="relative flex items-start justify-between gap-4">
              <div className="space-y-2 min-w-0">
                {todayReport ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    Selesai hari ini
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-orange-50 text-orange-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                    Menunggu catatan
                  </span>
                )}

                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-ink leading-snug">
                  {todayReport ? "Logbook hari ini sudah tercatat" : "Belum isi logbook hari ini"}
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed max-w-lg">
                  {todayReport
                    ? "Semua aktivitas harianmu sudah aman tersimpan dan siap dicetak."
                    : "Catat ringkasan aktivitas hari ini selagi masih segar biar rekap mingguan tetap rapi."}
                </p>
              </div>

              <span
                className={`w-11 h-11 rounded-2xl shrink-0 hidden sm:flex items-center justify-center ${
                  todayReport
                    ? "bg-green-50 text-green-700"
                    : "bg-brand-primary/12 text-brand-primary"
                }`}
              >
                {todayReport ? <CheckCircle2 size={22} /> : <PenLine size={20} />}
              </span>
            </div>

            <div className="relative flex flex-wrap items-center gap-2">
              {todayReport ? (
                <>
                  <Link
                    href={`/report/${todayReport.id}`}
                    className="liquid-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
                  >
                    <span>Lihat detail</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    href={`/report/${todayReport.id}/edit`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-ink/75 bg-ink/[0.04] hover:bg-ink/[0.06] border border-ink/10 transition-colors"
                  >
                    Edit catatan
                  </Link>
                </>
              ) : (
                <Link
                  href="/report/new"
                  className="liquid-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium"
                >
                  <Plus size={16} strokeWidth={2.4} />
                  <span>Isi logbook sekarang</span>
                </Link>
              )}
            </div>
          </div>

          {/* Card 2: Compact Dual Metric Strip */}
          <div className="grid grid-cols-2 gap-3.5">
            <Link
              href="/report"
              className="liquid-card p-4 sm:p-5 flex items-center justify-between gap-3 group transition-transform min-w-0"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-muted">Total entri</p>
                <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink tabular-nums leading-none mt-1.5">
                  {totalCount}
                </p>
                <p className="text-[11px] text-ink-muted mt-1.5 truncate">semua logbook aktif</p>
              </div>
              <span className="w-10 h-10 rounded-2xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <FileText size={18} />
              </span>
            </Link>

            <Link
              href="/report/calendar"
              className="liquid-card p-4 sm:p-5 flex items-center justify-between gap-3 group transition-transform min-w-0"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-muted">Bulan ini</p>
                <p className="text-3xl sm:text-4xl font-semibold tracking-tight text-brand-primary tabular-nums leading-none mt-1.5">
                  {monthCount}
                </p>
                <p className="text-[11px] text-ink-muted mt-1.5 truncate capitalize">
                  {currentMonthLabel}
                </p>
              </div>
              <span className="w-10 h-10 rounded-2xl bg-brand-accent/14 text-brand-primary dark:text-brand-accent flex items-center justify-center shrink-0">
                <CalendarDays size={18} />
              </span>
            </Link>
          </div>

          {/* Card 3: Chat Intern (slim strip) */}
          {canChat && (
            <Link
              href="/chat"
              className="liquid-card p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group transition-transform"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-10 h-10 rounded-2xl bg-brand-primary/12 text-brand-primary flex items-center justify-center shrink-0">
                  <MessagesSquare size={19} />
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-paper" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-ink">Ruang Chat Intern</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-50 text-green-700">
                      Live
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mt-0.5 truncate">
                    Ngobrol santai, emoji &amp; <span className="text-brand-primary font-medium">@mention</span> rekan magang.
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-ink/[0.05] group-hover:bg-brand-primary group-hover:text-white text-ink transition-colors shrink-0">
                <span>Buka chat</span>
                <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </Link>
          )}

          {/* Card 4: Pintasan Cepat */}
          <div className={`liquid-card p-3.5 sm:p-4 flex flex-col justify-center gap-2 ${canChat ? "" : "flex-1"}`}>
            <p className="text-[11px] font-medium text-ink-muted px-1">Pintasan cepat</p>
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/report/calendar"
                className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-2xl bg-ink/[0.04] hover:bg-ink/[0.06] transition-colors min-w-0"
              >
                <CalendarDays size={15} className="text-brand-primary shrink-0" />
                <span className="text-xs font-medium text-ink truncate">Kalender</span>
              </Link>
              <Link
                href="/recap"
                className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-2xl bg-ink/[0.04] hover:bg-ink/[0.06] transition-colors min-w-0"
              >
                <CalendarRange size={15} className="text-brand-primary shrink-0" />
                <span className="text-xs font-medium text-ink truncate">Rekap</span>
              </Link>
              {isStaff ? (
                <Link
                  href="/reports"
                  className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-2xl bg-ink/[0.04] hover:bg-ink/[0.06] transition-colors min-w-0"
                >
                  <Users size={15} className="text-brand-primary shrink-0" />
                  <span className="text-xs font-medium text-ink truncate">Tim</span>
                </Link>
              ) : (
                <Link
                  href="/trash"
                  className="flex items-center justify-center sm:justify-start gap-2 px-3 py-2.5 rounded-2xl bg-ink/[0.04] hover:bg-ink/[0.06] transition-colors min-w-0"
                >
                  <Trash2 size={15} className="text-brand-primary shrink-0" />
                  <span className="text-xs font-medium text-ink truncate">Sampah</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LOGBOOK TERAKHIR */}
        <section className="lg:col-span-5 flex flex-col min-w-0">
          <div className="liquid-card p-3.5 sm:p-4 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between gap-2 px-1.5 pb-2.5 border-b border-ink/10 shrink-0">
              <h2 className="text-sm sm:text-base font-semibold text-ink">Logbook terakhir</h2>
              <Link
                href="/report"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline shrink-0"
              >
                <span>Semua</span>
                <ArrowRight size={13} />
              </Link>
            </div>

            {recent?.length ? (
              <>
                <div className="flex-1 space-y-0.5 pt-2">
                  {recent.map((r: any) => {
                    const dt = parseDateSafe(r.tanggal);
                    const activityCount = r.report_activities?.length || 0;
                    const status = getAttendanceMeta(r.attendance);

                    return (
                      <Link
                        key={r.id}
                        href={`/report/${r.id}`}
                        className="flex items-center justify-between gap-2.5 p-2 rounded-2xl hover:bg-ink/[0.04] transition-colors group"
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
                              {fullDateFmt.format(dt)}
                            </p>
                            <p className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                              <span>{weekdayFmt.format(dt)}</span>
                              <span className="opacity-40">·</span>
                              <span className="tabular-nums">{activityCount} aktivitas</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium ${status.pill}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                            <span className="hidden sm:inline">{status.label}</span>
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-ink/30 group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all"
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>

                <div className="mt-auto pt-2.5 px-1.5 border-t border-ink/10 flex items-center justify-between text-[11px] text-ink-muted shrink-0">
                  <span className="tabular-nums">
                    {recent.length} dari {totalCount} entri
                  </span>
                  <Link
                    href="/report"
                    className="font-medium text-brand-primary hover:underline inline-flex items-center gap-1"
                  >
                    <span>Kelola semua</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/40 flex items-center justify-center">
                  <Clock size={20} />
                </div>
                <div>
                  <p className="text-sm font-medium text-ink">Belum ada logbook</p>
                  <p className="text-xs text-ink-muted mt-1">
                    Catat aktivitas harianmu untuk membuat logbook pertama.
                  </p>
                </div>
                <Link
                  href="/report/new"
                  className="liquid-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium"
                >
                  <Plus size={14} strokeWidth={2.4} />
                  <span>Buat logbook</span>
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}