"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

type ReviewItem = {
  id: string;
  tanggal: string;
  attendance: string;
  user_nama: string;
  departemen_nama: string;
  batch: number;
  activity_count: number;
  review: {
    id: string;
    reviewed_at: string;
    reviewer_nama: string;
    notes: string | null;
  } | null;
};

const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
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

function formatSafe(dateStr: string | null | undefined, fmt: Intl.DateTimeFormat): string {
  if (!dateStr) return "—";
  const dt = parseDateSafe(dateStr);
  return Number.isNaN(dt.getTime()) ? "—" : fmt.format(dt);
}

function toDateKey(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "" : dateKeyFmt.format(dt);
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

export default function ReviewsListClient({
  reports: initialReports,
  departemenList,
  namesList,
}: {
  reports: ReviewItem[];
  departemenList: string[];
  namesList: string[];
}) {
  void namesList;

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [reports, setReports] = useState(initialReports);
  const [processing, setProcessing] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "reviewed">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [departemenFilter, setDepartemenFilter] = useState("");
  const [nameFilter, setNameFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");

  const sortedDepartemen = useMemo(
    () => [...departemenList].sort((a, b) => a.localeCompare(b, "id")),
    [departemenList]
  );

  const handleToggleReview = async (reportId: string, currentReview: ReviewItem["review"]) => {
    setProcessing(reportId);

    if (currentReview) {
      const { error } = await supabase
        .from("report_reviews")
        .delete()
        .eq("id", currentReview.id);

      setProcessing(null);

      if (error) {
        toast.error("Gagal batalin: " + error.message);
        return;
      }

      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, review: null } : r)));
      toast.success("Tanda tinjau dibatalkan");
      router.refresh();
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setProcessing(null);
        toast.error("Sesi habis, login ulang");
        return;
      }

      const { data, error } = await supabase
        .from("report_reviews")
        .insert({ report_id: reportId, reviewed_by: user.id })
        .select("id, reviewed_at, reviewed_by, notes, profiles:reviewed_by (nama)")
        .single();

      setProcessing(null);

      if (error) {
        toast.error("Gagal tandai: " + error.message);
        return;
      }

      const rawProfile = (data as any).profiles;
      const reviewerNama = Array.isArray(rawProfile) ? rawProfile[0]?.nama : rawProfile?.nama;

      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId
            ? {
                ...r,
                review: {
                  id: data.id,
                  reviewed_at: data.reviewed_at,
                  reviewer_nama: reviewerNama || "—",
                  notes: data.notes,
                },
              }
            : r
        )
      );
      toast.success("Logbook ditandai sudah ditinjau");
      router.refresh();
    }
  };

  const resetFilters = () => {
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
    setDepartemenFilter("");
    setNameFilter("");
    setBatchFilter("");
  };

  const filteredReports = useMemo(() => {
    const q = nameFilter.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter === "pending" && r.review) return false;
      if (statusFilter === "reviewed" && !r.review) return false;

      if (dateFrom || dateTo) {
        const key = toDateKey(r.tanggal);
        if (!key) return false;
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
      }

      if (departemenFilter && r.departemen_nama !== departemenFilter) return false;
      if (q && !r.user_nama.toLowerCase().includes(q)) return false;
      if (batchFilter && String(r.batch) !== batchFilter) return false;

      return true;
    });
  }, [reports, statusFilter, dateFrom, dateTo, departemenFilter, nameFilter, batchFilter]);

  const { reviewedCount, pendingCount } = useMemo(() => {
    let reviewed = 0;
    for (const r of reports) {
      if (r.review) reviewed++;
    }
    return { reviewedCount: reviewed, pendingCount: reports.length - reviewed };
  }, [reports]);

  const batchOptions = useMemo(
    () => Array.from(new Set([1, 2, ...reports.map((r) => r.batch)])).sort((a, b) => a - b),
    [reports]
  );

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0) +
    (departemenFilter ? 1 : 0) +
    (nameFilter ? 1 : 0) +
    (batchFilter ? 1 : 0);

  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Review Logbook
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
              {reports.length} logbook
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Pantau dan tandai logbook intern yang sudah ditinjau.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            <span className="text-ink font-semibold">{filteredReports.length}</span> / {reports.length} tampil
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-red-600 bg-red-50 hover:opacity-80 transition-opacity"
            >
              <X size={12} />
              <span>Reset ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* CLICKABLE KPI FILTER CARDS */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter("all")}
          aria-pressed={statusFilter === "all"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            statusFilter === "all"
              ? "ring-2 ring-brand-primary/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Semua</p>
            <p className="text-2xl sm:text-3xl font-semibold text-ink tabular-nums leading-none mt-1">
              {reports.length}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary items-center justify-center shrink-0">
            <ClipboardCheck size={16} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("reviewed")}
          aria-pressed={statusFilter === "reviewed"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            statusFilter === "reviewed"
              ? "ring-2 ring-green-500/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Ditinjau</p>
            <p className="text-2xl sm:text-3xl font-semibold text-green-700 tabular-nums leading-none mt-1">
              {reviewedCount}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-green-50 text-green-700 items-center justify-center shrink-0">
            <CheckCircle2 size={16} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter("pending")}
          aria-pressed={statusFilter === "pending"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            statusFilter === "pending"
              ? "ring-2 ring-orange-500/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Belum</p>
            <p className="text-2xl sm:text-3xl font-semibold text-orange-700 tabular-nums leading-none mt-1">
              {pendingCount}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-orange-50 text-orange-700 items-center justify-center shrink-0">
            <Clock size={16} />
          </span>
        </button>
      </div>

      {/* SINGLE-ROW FILTER BAR */}
      <section className="liquid-card p-3 sm:p-3.5 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-2 lg:col-span-4 space-y-1">
            <label htmlFor="review-search-name" className="text-[11px] font-medium text-ink-muted pl-1">
              Cari nama intern
            </label>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
              />
              <input
                id="review-search-name"
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Ketik nama untuk mencari..."
                className={`${fieldClass} pl-9 pr-8`}
              />
              {nameFilter && (
                <button
                  type="button"
                  onClick={() => setNameFilter("")}
                  aria-label="Hapus pencarian nama"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.08] transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="review-date-from" className="text-[11px] font-medium text-ink-muted pl-1">
              Dari
            </label>
            <input
              id="review-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="review-date-to" className="text-[11px] font-medium text-ink-muted pl-1">
              Sampai
            </label>
            <input
              id="review-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="review-departemen" className="text-[11px] font-medium text-ink-muted pl-1">
              Departemen
            </label>
            <select
              id="review-departemen"
              value={departemenFilter}
              onChange={(e) => setDepartemenFilter(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" className="bg-paper text-ink">
                Semua
              </option>
              {sortedDepartemen.map((d) => (
                <option key={d} value={d} className="bg-paper text-ink">
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="review-batch" className="text-[11px] font-medium text-ink-muted pl-1">
              Batch
            </label>
            <select
              id="review-batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" className="bg-paper text-ink">
                Semua
              </option>
              {batchOptions.map((b) => (
                <option key={b} value={String(b)} className="bg-paper text-ink">
                  Batch {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        {invalidRange && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 pl-1">
            <AlertCircle size={13} className="shrink-0" />
            <span>Tanggal &quot;Dari&quot; tidak boleh lebih besar dari &quot;Sampai&quot;.</span>
          </p>
        )}
      </section>

      {/* LIST */}
      {filteredReports.length === 0 ? (
        <div className="liquid-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">Tidak ada logbook yang cocok</p>
            <p className="text-xs text-ink-muted mt-1">
              Coba ubah filter tanggal, departemen, batch, atau kata kunci pencarian.
            </p>
          </div>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium text-brand-primary bg-brand-primary/10 hover:bg-brand-primary/18 transition-colors"
            >
              <X size={13} />
              <span>Reset filter</span>
            </button>
          )}
        </div>
      ) : (
        <div className="liquid-card p-1.5 sm:p-2 divide-y divide-ink/[0.06]">
          {filteredReports.map((r) => {
            const isReviewed = Boolean(r.review);
            const isBusy = processing === r.id;
            const attendance = getAttendanceMeta(r.attendance);

            return (
              <div
                key={r.id}
                className="px-2.5 py-2.5 sm:px-3.5 sm:py-2.5 hover:bg-ink/[0.03] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2.5 md:gap-4"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 leading-none ${
                      isReviewed
                        ? "bg-green-50 text-green-700"
                        : "bg-orange-50 text-orange-700"
                    }`}
                  >
                    <span className="text-xs font-semibold tabular-nums">
                      {formatSafe(r.tanggal, dayNumFmt)}
                    </span>
                    <span className="text-[10px] opacity-85 mt-0.5">
                      {formatSafe(r.tanggal, monthShortFmt)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[13px] sm:text-sm font-semibold text-ink leading-tight truncate">
                        {r.user_nama}
                      </p>
                      <span className="text-[11px] text-ink-muted">·</span>
                      <span className="text-xs font-medium text-ink/80">
                        {formatSafe(r.tanggal, fullDateFmt)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-ink/[0.05] text-ink/70 text-[10px] font-medium tabular-nums">
                        B{r.batch}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium ${attendance.pill}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${attendance.dot}`} />
                        {attendance.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-ink-muted mt-0.5">
                      <span>{r.departemen_nama}</span>
                      <span className="opacity-40">·</span>
                      <span className="tabular-nums">{r.activity_count} aktivitas</span>
                      <span className="opacity-40">·</span>
                      {isReviewed ? (
                        <span className="inline-flex items-center gap-1 font-medium text-green-700">
                          <CheckCircle2 size={11} className="shrink-0" />
                          <span>
                            Ditinjau {r.review?.reviewer_nama} ({formatSafe(r.review?.reviewed_at, shortDateFmt)})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-orange-700">
                          <Clock size={11} className="shrink-0" />
                          <span>Menunggu tinjauan</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pl-13 md:pl-0">
                  <Link
                    href={`/report/${r.id}`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors whitespace-nowrap"
                  >
                    <Eye size={13} />
                    <span>Lihat</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleToggleReview(r.id, r.review)}
                    disabled={isBusy}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap ${
                      isReviewed
                        ? "bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 text-ink/80"
                        : "liquid-btn-primary"
                    }`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Proses...</span>
                      </>
                    ) : isReviewed ? (
                      <>
                        <RotateCcw size={13} />
                        <span>Batal</span>
                      </>
                    ) : (
                      <>
                        <CheckCheck size={13} />
                        <span>Tandai</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}