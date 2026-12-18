"use client";

import { useEffect, useMemo, useState } from "react";
import { PDFDownloadLink, PDFViewer } from "@react-pdf/renderer";
import { Download, Eye, EyeOff, FileText, Loader2 } from "lucide-react";
import DailyReportPDF, { ReportPdfData } from "@/components/pdf/daily-report-pdf";

export default function PrintViewer({
  report,
  filename,
}: {
  report: ReportPdfData;
  filename: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    setMounted(true);
    setShowPreview(window.innerWidth >= 768);
  }, []);

  const pdfDocument = useMemo(() => <DailyReportPDF report={report} />, [report]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 text-xs sm:text-sm font-medium text-ink/85 transition-colors"
        >
          {showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
          <span>{showPreview ? "Tutup preview" : "Preview PDF"}</span>
        </button>

        {mounted && (
          <PDFDownloadLink
            document={pdfDocument}
            fileName={filename}
            className="liquid-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium"
          >
            {({ loading }) =>
              loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Menyiapkan...</span>
                </>
              ) : (
                <>
                  <Download size={14} />
                  <span>Download PDF</span>
                </>
              )
            }
          </PDFDownloadLink>
        )}
      </div>

      {mounted && showPreview && (
        <section className="liquid-card overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-ink/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm text-ink-muted">
              <FileText size={15} className="text-brand-primary shrink-0" />
              <span className="truncate font-medium text-ink/85">{filename}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-ink/[0.06] text-ink-muted text-[10px] font-semibold shrink-0">
              PDF
            </span>
          </div>
          <div className="h-[540px] md:h-[860px] bg-white">
            <PDFViewer width="100%" height="100%" showToolbar={false}>
              {pdfDocument}
            </PDFViewer>
          </div>
        </section>
      )}
    </div>
  );
}