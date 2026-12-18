"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import { createClient } from "@/lib/supabase/client";
import WeeklyReportPDF, { WeeklyReportData } from "@/components/pdf/weekly-report-pdf";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Printer,
} from "lucide-react";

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

function safeFormat(dateStr: string, fmt: Intl.DateTimeFormat): string {
  const dt = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return fmt.format(dt);
}

function BulkPrintLoading({ label }: { label: string }) {
  return (
    <div className="liquid-card p-12 min-h-[24rem] flex flex-col items-center justify-center gap-2.5 text-center">
      <Loader2 size={22} className="animate-spin text-brand-primary" />
      <p className="text-xs sm:text-sm font-medium text-ink-muted">{label}</p>
    </div>
  );
}

function BulkPrintContent() {
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const idsParam = searchParams.get("ids") || "";
  const ids = useMemo(
    () =>
      idsParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [idsParam]
  );

  const [mounted, setMounted] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<WeeklyReportData[]>([]);

  useEffect(() => {
    setMounted(true);
    setShowPreview(window.innerWidth >= 768);
  }, []);

  useEffect(() => {
    if (!ids.length) {
      setReports([]);
      setError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchData = async () => {
      const { data, error: fetchError } = await supabase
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
        .in("id", ids)
        .is("deleted_at", null)
        .order("tanggal", { ascending: true });

      if (cancelled) return;

      if (fetchError) {
        setError(fetchError.message);
        setReports([]);
      } else {
        setReports((data as WeeklyReportData[]) || []);
      }
      setLoading(false);
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [supabase, ids]);

  const first = reports[0];
  const last = reports[reports.length - 1];

  const periodLabel = useMemo(() => {
    if (!first || !last) return "";
    return `${safeFormat(first.tanggal, longFmt)} — ${safeFormat(last.tanggal, longFmt)}`;
  }, [first, last]);

  const filename = useMemo(() => {
    if (!first || !last) return "Logbook.pdf";
    const userName = first.profiles?.nama?.trim() || "user";
    return `Logbook-${userName.replace(/\s+/g, "_")}-${first.tanggal}_to_${last.tanggal}.pdf`;
  }, [first, last]);

  const pdfDocument = useMemo(
    () =>
      reports.length > 0 ? (
        <WeeklyReportPDF reports={reports} periodLabel={periodLabel} />
      ) : null,
    [reports, periodLabel]
  );

  if (!ids.length) {
    return (
      <div className="liquid-card p-10 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
          <Printer size={20} />
        </div>
        <div>
          <p className="text-sm sm:text-base font-semibold text-ink">Tidak ada logbook dipilih</p>
          <p className="text-xs text-ink-muted mt-1">
            Pilih minimal satu logbook dari daftar untuk mencetak gabungan.
          </p>
        </div>
        <Link
          href="/report"
          className="liquid-btn-primary h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke logbook</span>
        </Link>
      </div>
    );
  }

  if (loading) {
    return <BulkPrintLoading label="Memuat data logbook..." />;
  }

  if (error) {
    return (
      <div className="space-y-3.5">
        <Link
          href="/report"
          className="h-[36px] inline-flex items-center gap-1.5 px-4 rounded-full liquid-pill text-xs font-medium text-ink/80 hover:text-brand-primary transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke logbook</span>
        </Link>
        <div className="liquid-card p-4 sm:p-5 flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertCircle size={17} />
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-ink">Gagal memuat data</p>
            <p className="text-xs sm:text-sm text-red-600 dark:text-red-400 break-words">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!reports.length || !pdfDocument) {
    return (
      <div className="liquid-card p-10 text-center space-y-3">
        <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
          <FileText size={20} />
        </div>
        <div>
          <p className="text-sm sm:text-base font-semibold text-ink">Data tidak ditemukan</p>
          <p className="text-xs text-ink-muted mt-1">
            Logbook yang dipilih mungkin sudah dihapus atau tautan tidak valid.
          </p>
        </div>
        <Link
          href="/report"
          className="liquid-btn-primary h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke logbook</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* COMPACT 1-ROW HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/report"
            aria-label="Kembali ke daftar logbook"
            className="w-9 h-9 rounded-full liquid-pill flex items-center justify-center text-ink/75 hover:text-brand-primary transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
                Print Gabungan
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
                {reports.length} logbook
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5 tabular-nums truncate">
              Periode: {periodLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap pl-12 sm:pl-0">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 text-xs font-medium text-ink/85 transition-colors whitespace-nowrap"
          >
            {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showPreview ? "Tutup preview" : "Preview PDF"}</span>
          </button>

          {mounted && (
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
      </div>

      {/* SLIM INCLUDED-DATES STRIP */}
      <section className="liquid-card px-3.5 py-3 sm:px-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted mr-1 shrink-0">
          <Printer size={13} className="text-brand-primary" />
          <span>Digabung:</span>
        </span>
        {reports.map((r, idx) => (
          <span
            key={r.id}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink/[0.04] border border-ink/10 px-2.5 py-1 text-[11px] text-ink/85"
          >
            <span className="text-[10px] font-semibold text-ink-muted tabular-nums">
              {String(idx + 1).padStart(2, "0")}
            </span>
            <span className="font-medium">{safeFormat(r.tanggal, chipFmt)}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-semibold tabular-nums leading-none">
              {r.report_activities?.length || 0}x
            </span>
          </span>
        ))}
      </section>

      {/* PREVIEW */}
      {mounted && showPreview && (
        <section className="liquid-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-ink/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <FileText size={13} />
              </span>
              <span className="truncate text-xs font-medium text-ink/85">{filename}</span>
            </div>
            <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full bg-ink/[0.05] text-ink-muted text-[10px] font-medium shrink-0">
              Preview A4
            </span>
          </div>
          <div className="h-[540px] md:h-[820px] bg-white">
            <PDFViewer width="100%" height="100%" showToolbar={false}>
              {pdfDocument}
            </PDFViewer>
          </div>
        </section>
      )}
    </div>
  );
}

export default function BulkPrintPage() {
  return (
    <Suspense fallback={<BulkPrintLoading label="Menyiapkan halaman print..." />}>
      <BulkPrintContent />
    </Suspense>
  );
}