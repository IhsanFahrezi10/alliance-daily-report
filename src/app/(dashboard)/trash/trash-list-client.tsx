"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, Loader2, RotateCcw, Trash2 } from "lucide-react";

type TrashItem = {
  id: string;
  tanggal: string;
  deleted_at: string;
  report_activities: { id: string }[];
};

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
const deletedAtFmt = new Intl.DateTimeFormat("id-ID", {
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
  if (!dateStr) return "—";
  const dt = parseDateSafe(dateStr);
  return Number.isNaN(dt.getTime()) ? "—" : fmt.format(dt);
}

export default function TrashListClient({ reports: initialReports }: { reports: TrashItem[] }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [reports, setReports] = useState(initialReports);
  const [processing, setProcessing] = useState<{ id: string; action: "restore" | "delete" } | null>(
    null
  );

  const handleRestore = async (id: string) => {
    setProcessing({ id, action: "restore" });
    const { error } = await supabase.from("reports").update({ deleted_at: null }).eq("id", id);
    setProcessing(null);

    if (error) {
      toast.error("Gagal memulihkan: " + error.message);
      return;
    }

    setReports((prev) => prev.filter((x) => x.id !== id));
    toast.success("Logbook dipulihkan");
    router.refresh();
  };

  const handlePermanentDelete = async (id: string) => {
    if (!window.confirm("Hapus PERMANEN logbook ini? Data tidak bisa dikembalikan.")) return;

    setProcessing({ id, action: "delete" });
    const { error } = await supabase.from("reports").delete().eq("id", id);
    setProcessing(null);

    if (error) {
      toast.error("Gagal menghapus: " + error.message);
      return;
    }

    setReports((prev) => prev.filter((x) => x.id !== id));
    toast.success("Logbook dihapus permanen");
  };

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Sampah
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-ink/[0.05] text-ink/70 text-[11px] font-medium tabular-nums">
              {reports.length} item
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Logbook yang dihapus masih bisa dipulihkan dari halaman ini.
          </p>
        </div>

        <Link
          href="/report"
          className="liquid-pill h-[36px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs font-medium text-ink/80 hover:text-brand-primary transition-colors shrink-0 self-start sm:self-auto"
        >
          <ArrowLeft size={14} />
          <span>Kembali</span>
        </Link>
      </div>

      {/* SLIM INFO STRIP */}
      {reports.length > 0 && (
        <div className="liquid-card px-3.5 py-2.5 flex items-start sm:items-center gap-2.5 relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-orange-500"
            aria-hidden="true"
          />
          <AlertTriangle size={15} className="text-orange-600 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-[11px] sm:text-xs text-ink-muted leading-relaxed">
            Pilih <span className="font-medium text-ink">Pulihkan</span> untuk mengembalikan ke
            daftar logbook, atau{" "}
            <span className="font-medium text-red-600">Hapus permanen</span> untuk menghapus
            selamanya.
          </p>
        </div>
      )}

      {/* 2-COLUMN DESKTOP GRID */}
      {reports.length ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
          {reports.map((r) => {
            const isBusy = processing?.id === r.id;
            const isRestoring = isBusy && processing?.action === "restore";
            const isDeleting = isBusy && processing?.action === "delete";
            const activityCount = r.report_activities?.length || 0;

            return (
              <div
                key={r.id}
                className="liquid-card p-3 sm:px-4 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-ink/[0.06] text-ink/70 flex flex-col items-center justify-center shrink-0 leading-none">
                    <span className="text-xs font-semibold tabular-nums">
                      {formatSafe(r.tanggal, dayNumFmt)}
                    </span>
                    <span className="text-[10px] opacity-80 mt-0.5">
                      {formatSafe(r.tanggal, monthShortFmt)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] sm:text-sm font-semibold text-ink truncate">
                      {formatSafe(r.tanggal, fullDateFmt)}
                    </p>
                    <p className="text-[11px] text-ink-muted flex items-center gap-1.5 mt-0.5 truncate">
                      <span>{formatSafe(r.tanggal, weekdayFmt)}</span>
                      <span className="opacity-40">·</span>
                      <span className="tabular-nums">{activityCount} aktivitas</span>
                    </p>
                    <p className="text-[10px] font-medium text-red-600/85 mt-1 tabular-nums">
                      Dihapus: {formatSafe(r.deleted_at, deletedAtFmt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pl-13 sm:pl-0">
                  <button
                    type="button"
                    onClick={() => handleRestore(r.id)}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-brand-primary bg-brand-primary/10 hover:bg-brand-primary/18 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    {isRestoring ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <RotateCcw size={12} />
                    )}
                    <span>{isRestoring ? "Proses..." : "Pulihkan"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePermanentDelete(r.id)}
                    disabled={isBusy}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-red-600 bg-red-50 hover:opacity-80 transition-opacity disabled:opacity-50 whitespace-nowrap"
                  >
                    {isDeleting ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Trash2 size={12} />
                    )}
                    <span>{isDeleting ? "Proses..." : "Hapus"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="liquid-card p-10 text-center space-y-2.5">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <Trash2 size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">Sampah kosong</p>
            <p className="text-xs text-ink-muted mt-1">
              Logbook yang kamu hapus akan muncul di sini.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}