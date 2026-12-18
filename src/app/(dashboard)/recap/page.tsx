"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/client";
import WeeklyReportPDF, { WeeklyReportData } from "@/components/pdf/weekly-report-pdf";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarRange,
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
} from "lucide-react";

const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const longFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const chipFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

function getWeekRangeWIB(weekOffset = 0) {
  const [y, m, d] = keyFmt.format(new Date()).split("-").map(Number);
  const utcNoon = Date.UTC(y, m - 1, d, 12, 0, 0);
  const dayOfWeek = new Date(utcNoon).getUTCDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(utcNoon + (diffToMonday + weekOffset * 7) * 86_400_000);
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  return {
    from: keyFmt.format(monday),
    to: keyFmt.format(sunday),
  };
}

function safeFormat(dateStr: string, fmt: Intl.DateTimeFormat): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "—";
  return fmt.format(new Date(`${dateStr}T12:00:00Z`));
}

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all tabular-nums dark:[color-scheme:dark]";

export default function RecapPage() {
  const supabase = useMemo(() => createClient(), []);
  const thisWeekRange = useMemo(() => getWeekRangeWIB(0), []);
  const lastWeekRange = useMemo(() => getWeekRangeWIB(-1), []);

  const [mounted, setMounted] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<WeeklyReportData[]>([]);
  const [userName, setUserName] = useState("");
  const [from, setFrom] = useState(thisWeekRange.from);
  const [to, setTo] = useState(thisWeekRange.to);

  useEffect(() => {
    setMounted(true);
    setShowPreview(window.innerWidth >= 768);
  }, []);

  useEffect(() => {
    if (!from || !to || from > to) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) setLoading(false);
        return;
      }

      const { data: reportsData } = await supabase
        .from("reports")
        .select(
          `
          *,
          profiles:user_id (
            nama, role, mentor_nama, batch, avatar_url,
            departemen:departemen_id (nama)
          ),
          report_activities (*)
        `
        )
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .gte("tanggal", from)
        .lte("tanggal", to)
        .order("tanggal", { ascending: true });

      if (cancelled) return;

      const list = (reportsData as WeeklyReportData[]) || [];
      setReports(list);

      if (list.length > 0) {
        setUserName((list[0] as any).profiles?.nama || "");
      } else {
        const { data: profile } = await supabase
          .from("profiles")
          .select("nama")
          .eq("id", user.id)
          .single();
        if (!cancelled) setUserName(profile?.nama || "");
      }

      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [supabase, from, to]);

  const setThisWeek = () => {
    setFrom(thisWeekRange.from);
    setTo(thisWeekRange.to);
  };

  const setLastWeek = () => {
    setFrom(lastWeekRange.from);
    setTo(lastWeekRange.to);
  };

  const isThisWeek = from === thisWeekRange.from && to === thisWeekRange.to;
  const isLastWeek = from === lastWeekRange.from && to === lastWeekRange.to;

  const periodLabel = useMemo(
    () => `${safeFormat(from, longFmt)} — ${safeFormat(to, longFmt)}`,
    [from, to]
  );

  const safeName = userName.trim().replace(/\s+/g, "_") || "Intern";
  const filename = `Weekly-Report-${safeName}-${from}_to_${to}.pdf`;

  const pdfDocument = useMemo(
    () =>
      reports.length > 0 ? (
        <WeeklyReportPDF reports={reports} periodLabel={periodLabel} />
      ) : null,
    [reports, periodLabel]
  );

  const invalidRange = Boolean(from && to && from > to);
  const canExport = !invalidRange && !loading && reports.length > 0;

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Rekap Mingguan
            </h1>
            {!invalidRange && !loading && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
                {reports.length} hari terisi
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Gabungkan logbook harian dalam satu rentang tanggal menjadi PDF siap cetak.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="liquid-pill h-[36px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs font-medium text-ink/80 hover:text-brand-primary transition-colors shrink-0 self-start sm:self-auto"
        >
          <ArrowLeft size={14} />
          <span>Kembali</span>
        </Link>
      </div>

      {/* UNIFIED CONTROL BAR */}
      <section className="liquid-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-end gap-2.5 flex-1">
            <div className="space-y-1 lg:w-44">
              <label htmlFor="recap-from" className="text-[11px] font-medium text-ink-muted pl-1">
                Dari tanggal
              </label>
              <input
                id="recap-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="space-y-1 lg:w-44">
              <label htmlFor="recap-to" className="text-[11px] font-medium text-ink-muted pl-1">
                Sampai tanggal
              </label>
              <input
                id="recap-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={setThisWeek}
                aria-pressed={isThisWeek}
                className={`h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  isThisWeek
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-ink/[0.04] hover:bg-ink/[0.08] border border-ink/10 text-ink/80"
                }`}
              >
                Minggu ini
              </button>
              <button
                type="button"
                onClick={setLastWeek}
                aria-pressed={isLastWeek}
                className={`h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  isLastWeek
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-ink/[0.04] hover:bg-ink/[0.08] border border-ink/10 text-ink/80"
                }`}
              >
                Minggu lalu
              </button>
            </div>
          </div>

          {canExport && (
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors whitespace-nowrap"
              >
                {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showPreview ? "Tutup preview" : "Preview PDF"}</span>
              </button>

              {mounted && pdfDocument && (
                <PDFDownloadLink
                  document={pdfDocument}
                  fileName={filename}
                  className="liquid-btn-primary h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs font-medium whitespace-nowrap"
                >
                  {({ loading: pdfLoading }) =>
                    pdfLoading ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Menyiapkan...</span>
                      </>
                    ) : (
                      <>
                        <Download size={13} />
                        <span>Download PDF</span>
                      </>
                    )
                  }
                </PDFDownloadLink>
              )}
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-ink/[0.08] flex items-center justify-between gap-2.5 flex-wrap">
          {invalidRange ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
              <AlertCircle size={13} className="shrink-0" />
              <span>Tanggal &quot;Dari&quot; tidak boleh lebih besar dari &quot;Sampai&quot;.</span>
            </p>
          ) : (
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <Calendar size={13} className="text-brand-primary shrink-0" />
              <span className="text-ink-muted">Periode:</span>
              <span className="font-medium text-ink tabular-nums">{periodLabel}</span>
            </div>
          )}

          {canExport && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {reports.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-ink/[0.04] border border-ink/10 text-[11px] font-medium text-ink/80 tabular-nums"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
                  {safeFormat(r.tanggal, chipFmt)}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BODY STATE */}
      {invalidRange ? (
        <div className="liquid-card p-10 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle size={20} />
          </div>
          <p className="text-sm sm:text-base font-semibold text-ink">Rentang tanggal belum valid</p>
          <p className="text-xs text-ink-muted">
            Pastikan tanggal awal lebih kecil atau sama dengan tanggal akhir.
          </p>
        </div>
      ) : loading ? (
        <div className="liquid-card p-12 flex flex-col items-center justify-center gap-2.5 text-center">
          <Loader2 size={22} className="animate-spin text-brand-primary" />
          <p className="text-xs sm:text-sm font-medium text-ink-muted">Memuat data rekap mingguan...</p>
        </div>
      ) : !from || !to ? (
        <div className="liquid-card p-10 text-center space-y-2">
          <p className="text-sm sm:text-base font-semibold text-ink">Pilih tanggal terlebih dahulu</p>
          <p className="text-xs text-ink-muted">
            Lengkapi kedua kolom tanggal untuk mulai membuat rekap PDF.
          </p>
        </div>
      ) : reports.length === 0 ? (
        <div className="liquid-card p-10 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <CalendarRange size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">
              Tidak ada logbook di periode ini
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Coba geser rentang tanggal atau isi logbook harian terlebih dahulu.
            </p>
          </div>
        </div>
      ) : (
        mounted &&
        showPreview &&
        pdfDocument && (
          <section className="liquid-card overflow-hidden">
            <div className="px-4 py-2.5 border-b border-ink/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6.5 h-6.5 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                  <FileText size={13} />
                </span>
                <span className="text-xs font-medium text-ink truncate">{filename}</span>
              </div>
              <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-ink/[0.05] text-[10px] font-medium text-ink-muted shrink-0">
                Preview A4
              </span>
            </div>
            <div className="h-[540px] md:h-[820px] bg-white">
              <PDFViewer width="100%" height="100%" showToolbar={false}>
                {pdfDocument}
              </PDFViewer>
            </div>
          </section>
        )
      )}
    </div>
  );
}