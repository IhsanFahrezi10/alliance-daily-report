"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";

type ReportItem = {
  id: string;
  tanggal: string;
  created_at: string;
  attendance: string;
  kendala: string | null;
  lesson_learned: string | null;
  catatan: string | null;
  report_activities: { id: string; status: string; deskripsi: string }[];
  review: { id: string; reviewed_at: string } | null;
};

type ReviewFilter = "all" | "reviewed" | "pending";
type AttendanceFilter = "all" | "Present" | "Excused" | "Sick";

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
const dayNumFmt = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  timeZone: "Asia/Jakarta",
});
const monthShortFmt = new Intl.DateTimeFormat("id-ID", {
  month: "short",
  timeZone: "Asia/Jakarta",
});
const reviewTitleFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function parseDateSafe(dateStr: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
}

function formatSafe(dateStr: string | null | undefined, fmt: Intl.DateTimeFormat): string {
  if (!dateStr) return "";
  const dt = parseDateSafe(dateStr);
  return Number.isNaN(dt.getTime()) ? "" : fmt.format(dt);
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

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 px-3 text-xs sm:text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all";

export default function ReportListClient({ reports: initialReports }: { reports: ReportItem[] }) {
  const supabase = useMemo(() => createClient(), []);
  const [reports, setReports] = useState(initialReports);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [search, setSearch] = useState("");
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [attendanceFilter, setAttendanceFilter] = useState<AttendanceFilter>("all");
  const [monthFilter, setMonthFilter] = useState("");

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (q) {
        const matched = [
          r.kendala,
          r.lesson_learned,
          r.catatan,
          ...r.report_activities.map((a) => a.deskripsi),
        ]
          .filter(Boolean)
          .some((text) => text!.toLowerCase().includes(q));
        if (!matched) return false;
      }

      if (reviewFilter === "reviewed" && !r.review) return false;
      if (reviewFilter === "pending" && r.review) return false;

      if (attendanceFilter !== "all" && r.attendance !== attendanceFilter) return false;

      if (monthFilter && r.tanggal.slice(0, 7) !== monthFilter) return false;

      return true;
    });
  }, [reports, search, reviewFilter, attendanceFilter, monthFilter]);

  const { reviewedCount, pendingCount } = useMemo(() => {
    let reviewed = 0;
    for (const r of reports) {
      if (r.review) reviewed++;
    }
    return { reviewedCount: reviewed, pendingCount: reports.length - reviewed };
  }, [reports]);

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (reviewFilter !== "all" ? 1 : 0) +
    (attendanceFilter !== "all" ? 1 : 0) +
    (monthFilter ? 1 : 0);

  const resetFilters = () => {
    setSearch("");
    setReviewFilter("all");
    setAttendanceFilter("all");
    setMonthFilter("");
  };

  const allSelected =
    filteredReports.length > 0 && filteredReports.every((r) => selected.has(r.id));
  const someSelected = selected.size > 0;

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredReports.map((r) => r.id)));
    }
  };

  const clearSelection = () => setSelected(new Set());

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus logbook ini? Bisa dipulihkan dari menu Sampah.")) return;

    const prev = reports;
    setReports((r) => r.filter((x) => x.id !== id));
    setSelected((s) => {
      const n = new Set(s);
      n.delete(id);
      return n;
    });

    const { error } = await supabase
      .from("reports")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      setReports(prev);
      toast.error("Gagal menghapus: " + error.message);
      return;
    }

    toast.success("Logbook dipindah ke Sampah");
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Hapus ${selected.size} logbook? Bisa dipulihkan dari menu Sampah.`)) return;

    const ids = Array.from(selected);
    const prev = reports;

    setReports((r) => r.filter((x) => !selected.has(x.id)));
    setSelected(new Set());

    const { error } = await supabase
      .from("reports")
      .update({ deleted_at: new Date().toISOString() })
      .in("id", ids);

    if (error) {
      setReports(prev);
      toast.error("Gagal menghapus: " + error.message);
      return;
    }

    toast.success(`${ids.length} logbook dipindah ke Sampah`);
  };

  const bulkPrintUrl = useMemo(() => {
    if (!someSelected) return "#";
    return `/report/bulk-print?ids=${Array.from(selected).join(",")}`;
  }, [selected, someSelected]);

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Logbook Saya
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
              {reports.length} entri
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Cari, filter, cetak PDF, dan kelola seluruh catatan harianmu.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Link
            href="/report/calendar"
            className="h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium text-ink/80 bg-ink/[0.04] hover:bg-ink/[0.07] border border-ink/10 transition-colors"
          >
            <Calendar size={14} className="text-brand-primary" />
            <span>Kalender</span>
          </Link>
          <Link
            href="/trash"
            className="h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-xs sm:text-sm font-medium text-ink/80 bg-ink/[0.04] hover:bg-ink/[0.07] border border-ink/10 transition-colors"
          >
            <Trash2 size={14} className="text-ink/55" />
            <span>Sampah</span>
          </Link>
          <Link
            href="/report/new"
            className="liquid-btn-primary h-[38px] inline-flex items-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium"
          >
            <Plus size={15} strokeWidth={2.4} />
            <span>Buat baru</span>
          </Link>
        </div>
      </div>

      {/* 3 CLICKABLE KPI FILTER CARDS */}
      {reports.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setReviewFilter("all")}
            aria-pressed={reviewFilter === "all"}
            className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              reviewFilter === "all"
                ? "ring-2 ring-brand-primary/50"
                : " opacity-85 hover:opacity-100"
            }`}
          >
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Semua</p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink tabular-nums leading-none mt-1">
                {reports.length}
              </p>
            </div>
            <span className="hidden sm:flex w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary items-center justify-center shrink-0">
              <FileText size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReviewFilter("reviewed")}
            aria-pressed={reviewFilter === "reviewed"}
            className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              reviewFilter === "reviewed"
                ? "ring-2 ring-green-500/50"
                : " opacity-85 hover:opacity-100"
            }`}
          >
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Ditinjau</p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-green-700 tabular-nums leading-none mt-1">
                {reviewedCount}
              </p>
            </div>
            <span className="hidden sm:flex w-9 h-9 rounded-xl bg-green-50 text-green-700 items-center justify-center shrink-0">
              <CheckCircle2 size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setReviewFilter("pending")}
            aria-pressed={reviewFilter === "pending"}
            className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
              reviewFilter === "pending"
                ? "ring-2 ring-orange-500/50"
                : " opacity-85 hover:opacity-100"
            }`}
          >
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Belum</p>
              <p className="text-2xl sm:text-3xl font-semibold tracking-tight text-orange-700 tabular-nums leading-none mt-1">
                {pendingCount}
              </p>
            </div>
            <span className="hidden sm:flex w-9 h-9 rounded-xl bg-orange-50 text-orange-600 items-center justify-center shrink-0">
              <Clock size={16} />
            </span>
          </button>
        </div>
      )}

      {/* SINGLE-ROW FILTER BAR */}
      {reports.length > 0 && (
        <section className="liquid-card p-3 sm:p-3.5 space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-2 lg:col-span-6 space-y-1">
              <label htmlFor="report-search" className="text-[11px] font-medium text-ink-muted pl-1">
                Cari logbook
              </label>
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
                />
                <input
                  id="report-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari aktivitas, kendala, atau lesson learned..."
                  className={`${fieldClass} pl-9 pr-8`}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-ink/45 hover:text-ink hover:bg-ink/[0.06] transition-colors"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label htmlFor="filter-attendance" className="text-[11px] font-medium text-ink-muted pl-1">
                Kehadiran
              </label>
              <select
                id="filter-attendance"
                value={attendanceFilter}
                onChange={(e) => setAttendanceFilter(e.target.value as AttendanceFilter)}
                className={`${fieldClass} cursor-pointer`}
              >
                <option value="all" className="bg-paper text-ink">
                  Semua kehadiran
                </option>
                <option value="Present" className="bg-paper text-ink">
                  Hadir
                </option>
                <option value="Excused" className="bg-paper text-ink">
                  Izin
                </option>
                <option value="Sick" className="bg-paper text-ink">
                  Sakit
                </option>
              </select>
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label htmlFor="filter-month" className="text-[11px] font-medium text-ink-muted pl-1">
                Bulan
              </label>
              <input
                id="filter-month"
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className={`${fieldClass} dark:[color-scheme:dark]`}
              />
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-ink/[0.08] flex-wrap">
              <p className="text-[11px] text-ink-muted tabular-nums">
                Menampilkan <span className="font-semibold text-ink">{filteredReports.length}</span>{" "}
                dari {reports.length} logbook ({activeFilterCount} filter aktif)
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-red-50 text-red-600 hover:opacity-85 transition-opacity"
              >
                <X size={12} />
                <span>Reset</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* COMPACT BULK TOOLBAR */}
      {filteredReports.length > 0 && (
        <div className="liquid-card px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <button
            type="button"
            onClick={toggleAll}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-ink/80 hover:text-brand-primary transition-colors shrink-0"
          >
            <span
              className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-colors ${
                allSelected
                  ? "bg-brand-primary border-brand-primary text-white"
                  : "border-ink/25 bg-ink/[0.03]"
              }`}
            >
              {allSelected && <Check size={12} strokeWidth={3} />}
            </span>
            <span>{allSelected ? "Batal pilih semua" : "Pilih semua"}</span>
          </button>

          {someSelected ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-semibold tabular-nums">
                {selected.size} dipilih
              </span>
              <button
                type="button"
                onClick={clearSelection}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-ink/70 bg-ink/[0.04] hover:bg-ink/[0.08] transition-colors"
              >
                <X size={11} />
                <span>Batal</span>
              </button>
              <Link
                href={bulkPrintUrl}
                className="liquid-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium"
              >
                <Printer size={12} />
                <span>Cetak</span>
              </Link>
              <button
                type="button"
                onClick={handleBulkDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-red-600 text-white hover:bg-red-700 transition-colors"
              >
                <Trash2 size={12} />
                <span>Hapus ({selected.size})</span>
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-ink-muted hidden sm:inline">
              Centang logbook untuk cetak PDF atau hapus sekaligus
            </span>
          )}
        </div>
      )}

      {/* LIST */}
      {filteredReports.length === 0 ? (
        <div className="liquid-card p-10 text-center space-y-3">
          {reports.length === 0 ? (
            <>
              <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/40 flex items-center justify-center mx-auto">
                <Calendar size={20} />
              </div>
              <div>
                <p className="text-sm sm:text-base font-semibold text-ink">Belum ada logbook</p>
                <p className="text-xs text-ink-muted mt-1">
                  Catat aktivitas harian pertamamu untuk mulai menyusun arsip.
                </p>
              </div>
              <Link
                href="/report/new"
                className="liquid-btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium"
              >
                <span>Buat logbook pertama</span>
                <ArrowUpRight size={14} />
              </Link>
            </>
          ) : (
            <>
              <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/40 flex items-center justify-center mx-auto">
                <Search size={18} />
              </div>
              <div>
                <p className="text-sm sm:text-base font-semibold text-ink">
                  Tidak ada hasil yang cocok
                </p>
                <p className="text-xs text-ink-muted mt-1">
                  Coba ubah kata kunci atau reset filter yang sedang aktif.
                </p>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium bg-ink/[0.05] hover:bg-ink/[0.08] border border-ink/10 text-ink transition-colors"
              >
                <X size={13} />
                <span>Reset filter</span>
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="liquid-card p-1.5 sm:p-2 divide-y divide-ink/[0.06]">
          {filteredReports.map((r) => {
            const isChecked = selected.has(r.id);
            const isReviewed = !!r.review;
            const dateText = formatSafe(r.tanggal, fullDateFmt);
            const weekdayText = formatSafe(r.tanggal, weekdayFmt);
            const dayNum = formatSafe(r.tanggal, dayNumFmt);
            const monthShort = formatSafe(r.tanggal, monthShortFmt);
            const activityCount = r.report_activities?.length || 0;
            const reviewTitle = r.review ? formatSafe(r.review.reviewed_at, reviewTitleFmt) : "";
            const attendance = getAttendanceMeta(r.attendance);

            return (
              <div
                key={r.id}
                className={`px-2.5 py-2.5 sm:px-3 sm:py-2.5 first:rounded-t-2xl last:rounded-b-2xl transition-colors ${
                  isChecked ? "bg-brand-primary/10" : "hover:bg-ink/[0.03]"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4">
                  {/* Left: Checkbox + Date Badge + Info */}
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleOne(r.id)}
                      aria-label={`Pilih logbook ${dateText}`}
                      aria-pressed={isChecked}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? "bg-brand-primary text-white"
                          : "bg-ink/[0.04] hover:bg-ink/[0.08] text-transparent border border-ink/12"
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </button>

                    <Link
                      href={`/report/${r.id}`}
                      className="flex items-center gap-3 min-w-0 flex-1 group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex flex-col items-center justify-center shrink-0 leading-none">
                        <span className="text-xs font-semibold tabular-nums">{dayNum}</span>
                        <span className="text-[10px] opacity-80 mt-0.5">{monthShort}</span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] sm:text-sm font-semibold text-ink truncate group-hover:text-brand-primary transition-colors">
                          {dateText}
                        </p>
                        <p className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                          <span>{weekdayText}</span>
                          <span className="opacity-40">·</span>
                          <span className="tabular-nums">{activityCount} aktivitas</span>
                        </p>
                      </div>

                      <ChevronRight
                        size={15}
                        className="md:hidden text-ink/30 group-hover:text-brand-primary shrink-0"
                      />
                    </Link>
                  </div>

                  {/* Right: Status Pills + Actions */}
                  <div className="flex items-center justify-between md:justify-end gap-2 pl-9.5 md:pl-0 flex-wrap shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${attendance.pill}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${attendance.dot}`} />
                        {attendance.label}
                      </span>

                      {isReviewed ? (
                        <span
                          title={reviewTitle ? `Ditinjau pada ${reviewTitle}` : "Sudah ditinjau"}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-50 text-green-700"
                        >
                          <CheckCircle2 size={11} />
                          <span>Ditinjau</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-50 text-orange-700">
                          <Clock size={11} />
                          <span>Belum</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/report/${r.id}`}
                        title="Lihat detail"
                        aria-label={`Lihat logbook ${dateText}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-primary bg-brand-primary/[0.08] hover:bg-brand-primary/15 transition-colors"
                      >
                        <Eye size={14} />
                      </Link>
                      <Link
                        href={`/report/${r.id}/edit`}
                        title="Edit logbook"
                        aria-label={`Edit logbook ${dateText}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-ink/70 bg-ink/[0.04] hover:text-brand-primary hover:bg-brand-primary/12 transition-colors"
                      >
                        <Pencil size={14} />
                      </Link>
                      <Link
                        href={`/report/${r.id}/print`}
                        title="Cetak PDF"
                        aria-label={`Cetak PDF logbook ${dateText}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-green-700 bg-green-50 hover:opacity-80 transition-opacity"
                      >
                        <Printer size={14} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        title="Hapus ke sampah"
                        aria-label={`Hapus logbook ${dateText}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 bg-red-50 hover:opacity-80 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}