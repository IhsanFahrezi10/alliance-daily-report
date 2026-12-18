"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ReportPdfData } from "@/components/pdf/daily-report-pdf";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";

const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function formatDateSafe(dateStr?: string): string {
  if (!dateStr) return "";
  const dt = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
  return Number.isNaN(dt.getTime()) ? "" : fullDateFmt.format(dt);
}

// Lazy-load PDF viewer — cuma di-download saat halaman print dibuka
const PrintViewer = dynamic(() => import("@/components/pdf/print-viewer"), {
  ssr: false,
  loading: () => (
    <div className="liquid-card p-12 min-h-[24rem] flex flex-col items-center justify-center gap-2.5 text-center">
      <Loader2 size={22} className="animate-spin text-brand-primary" />
      <p className="text-xs sm:text-sm font-medium text-ink-muted">Memuat PDF viewer...</p>
    </div>
  ),
});

export default function PrintReportPage() {
  const params = useParams();
  const reportId =
    typeof params.id === "string"
      ? params.id
      : Array.isArray(params.id)
        ? params.id[0] || ""
        : "";
  const supabase = useMemo(() => createClient(), []);
  const [report, setReport] = useState<ReportPdfData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId) {
      setError("ID logbook tidak valid");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchReport = async () => {
      const { data, error: fetchError } = await supabase
        .from("reports")
        .select(
          `
          *,
          profiles:user_id (
            nama,
            role,
            mentor_nama,
            avatar_url,
            batch,
            departemen:departemen_id (nama)
          ),
          report_activities (*)
        `
        )
        .eq("id", reportId)
        .single();

      if (cancelled) return;

      if (fetchError) {
        setError(fetchError.message);
        setReport(null);
      } else {
        setReport(data as ReportPdfData);
      }
      setLoading(false);
    };

    fetchReport();
    return () => {
      cancelled = true;
    };
  }, [supabase, reportId]);

  if (loading) {
    return (
      <div className="liquid-card p-12 min-h-[24rem] flex flex-col items-center justify-center gap-2.5 text-center">
        <Loader2 size={22} className="animate-spin text-brand-primary" />
        <p className="text-xs sm:text-sm font-medium text-ink-muted">Memuat data logbook...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="space-y-3.5">
        <Link
          href="/dashboard"
          className="h-[36px] inline-flex items-center gap-1.5 px-4 rounded-full liquid-pill text-xs font-medium text-ink/80 hover:text-brand-primary transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke dashboard</span>
        </Link>
        <div className="liquid-card p-4 sm:p-5 flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
            <AlertCircle size={17} />
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-ink">Gagal memuat logbook</p>
            <p className="text-xs sm:text-sm text-red-600 dark:text-red-400 break-words">
              {error || "Data tidak ditemukan"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const safeName = (report.profiles?.nama?.trim() || "user").replace(/\s+/g, "_");
  const filename = `Logbook-${safeName}-${report.tanggal}.pdf`;
  const formattedDate = formatDateSafe(report.tanggal);

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex items-center gap-3">
        <Link
          href={`/report/${reportId}`}
          aria-label="Kembali ke detail logbook"
          className="w-9 h-9 rounded-full liquid-pill flex items-center justify-center text-ink/75 hover:text-brand-primary transition-colors shrink-0"
        >
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Preview Logbook
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium">
              PDF A4
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5 truncate">
            {report.profiles?.nama || "—"}
            {formattedDate ? ` · ${formattedDate}` : ""}
          </p>
        </div>
      </div>

      {/* LAZY PDF VIEWER */}
      <PrintViewer report={report} filename={filename} />
    </div>
  );
}