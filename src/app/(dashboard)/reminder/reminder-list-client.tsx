"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  Send,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";

type Intern = {
  id: string;
  nama: string;
  no_wa: string | null;
  role: string;
  batch: number;
  departemen: string;
  has_submitted: boolean;
};

type Filter = "pending" | "all" | "submitted";

function normalizePhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return null;
}

function generateMessage(nama: string, tanggal: string): string {
  const logbookUrl = "https://alliance-daily-report.vercel.app/report/new";
  const monevUrl = "https://monev.maganghub.kemnaker.go.id/";
  return `Halo ${nama}!

Reminder untuk *${tanggal}* — jangan lupa isi 2 hal ini ya:
- Logbook harian:
${logbookUrl}

- Monev:
${monevUrl}

Kalau sudah diisi, abaikan pesan ini.

Terima kasih.
— Admin / HR Team`;
}

export default function ReminderListClient({
  interns,
  today,
  todayFormatted,
}: {
  interns: Intern[];
  today: string;
  todayFormatted: string;
}) {
  void today;

  const [filter, setFilter] = useState<Filter>("pending");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const submittedCount = useMemo(
    () => interns.filter((i) => i.has_submitted).length,
    [interns]
  );
  const pendingCount = interns.length - submittedCount;

  const filteredInterns = useMemo(() => {
    if (filter === "pending") return interns.filter((i) => !i.has_submitted);
    if (filter === "submitted") return interns.filter((i) => i.has_submitted);
    return interns;
  }, [interns, filter]);

  const handleCopy = async (intern: Intern) => {
    const msg = generateMessage(intern.nama, todayFormatted);
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedId(intern.id);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopiedId(null), 2000);
      toast.success("Pesan disalin ke clipboard");
    } catch {
      toast.error("Gagal salin pesan");
    }
  };

  const buildWaLink = (intern: Intern): string | null => {
    const phone = normalizePhone(intern.no_wa);
    if (!phone) return null;
    const msg = generateMessage(intern.nama, todayFormatted);
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard"
            aria-label="Kembali ke dashboard"
            className="w-9 h-9 rounded-full liquid-pill flex items-center justify-center text-ink/75 hover:text-brand-primary transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
                Reminder Center
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-orange-500/12 text-orange-700 dark:text-orange-300 text-[11px] font-medium tabular-nums">
                {pendingCount} belum isi
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{todayFormatted}</p>
          </div>
        </div>

        <p className="text-xs font-medium text-ink-muted pl-12 sm:pl-0 tabular-nums shrink-0">
          Menampilkan <span className="text-ink font-semibold">{filteredInterns.length}</span> peserta
        </p>
      </div>

      {/* CLICKABLE KPI FILTER CARDS */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setFilter("pending")}
          aria-pressed={filter === "pending"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            filter === "pending"
              ? "ring-2 ring-orange-500/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Belum isi</p>
            <p className="text-2xl sm:text-3xl font-semibold text-orange-700 dark:text-orange-300 tabular-nums leading-none mt-1">
              {pendingCount}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-orange-500/12 text-orange-700 dark:text-orange-300 items-center justify-center shrink-0">
            <Clock size={16} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter("submitted")}
          aria-pressed={filter === "submitted"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            filter === "submitted"
              ? "ring-2 ring-green-500/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Sudah isi</p>
            <p className="text-2xl sm:text-3xl font-semibold text-green-700 dark:text-green-300 tabular-nums leading-none mt-1">
              {submittedCount}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-green-500/12 text-green-700 dark:text-green-300 items-center justify-center shrink-0">
            <CheckCircle2 size={16} />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter("all")}
          aria-pressed={filter === "all"}
          className={`liquid-card p-3.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
            filter === "all"
              ? "ring-2 ring-brand-primary/50"
              : " opacity-85 hover:opacity-100"
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs font-medium text-ink-muted truncate">Semua</p>
            <p className="text-2xl sm:text-3xl font-semibold text-ink tabular-nums leading-none mt-1">
              {interns.length}
            </p>
          </div>
          <span className="hidden sm:flex w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary items-center justify-center shrink-0">
            <Users size={16} />
          </span>
        </button>
      </div>

      {/* 2-COLUMN DESKTOP GRID */}
      {filteredInterns.length === 0 ? (
        <div className="liquid-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-green-500/12 text-green-700 dark:text-green-300 flex items-center justify-center mx-auto">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">
              {filter === "pending"
                ? "Semua sudah mengisi logbook hari ini"
                : filter === "submitted"
                  ? "Belum ada yang mengisi hari ini"
                  : "Belum ada data peserta"}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {filter === "pending"
                ? "Tidak ada peserta yang perlu dikirim reminder."
                : "Coba klik kartu status lainnya."}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 sm:gap-3">
          {filteredInterns.map((intern) => {
            const waLink = buildWaLink(intern);
            const hasPhone = Boolean(normalizePhone(intern.no_wa));
            const isSubmitted = intern.has_submitted;
            const isStaff = intern.role === "admin" || intern.role === "super_admin";
            const isCopied = copiedId === intern.id;
            const initial = intern.nama?.charAt(0)?.toUpperCase() || "U";

            return (
              <div
                key={intern.id}
                className="liquid-card p-3 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className={`w-9 h-9 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                      isSubmitted
                        ? "bg-green-500/12 text-green-700 dark:text-green-300"
                        : "bg-orange-500/12 text-orange-700 dark:text-orange-300"
                    }`}
                  >
                    {initial}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-semibold text-ink truncate">{intern.nama}</p>
                      <span className="px-1.5 py-0.5 rounded-full bg-ink/[0.05] text-ink/70 text-[10px] font-medium tabular-nums shrink-0">
                        B{intern.batch}
                      </span>
                      {isStaff && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-medium capitalize shrink-0">
                          {intern.role === "super_admin" ? (
                            <ShieldCheck size={10} />
                          ) : (
                            <Shield size={10} />
                          )}
                          {intern.role.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-ink-muted mt-0.5">
                      <span className="truncate">{intern.departemen}</span>
                      <span className="opacity-40">·</span>
                      {hasPhone ? (
                        <span className="text-green-700 dark:text-green-300 font-medium tabular-nums">
                          {intern.no_wa}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-medium">
                          <AlertCircle size={10} />
                          No. WA kosong
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 pl-12 sm:pl-0">
                  {!isSubmitted ? (
                    <>
                      {hasPhone && waLink ? (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-green-600 text-white hover:bg-green-700 transition-colors shadow-sm whitespace-nowrap"
                        >
                          <Send size={11} />
                          <span>WA</span>
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-red-600 dark:text-red-400 bg-red-500/12 whitespace-nowrap">
                          <AlertCircle size={11} />
                          <span>Kosong</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleCopy(intern)}
                        title="Salin pesan untuk kirim manual"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors whitespace-nowrap"
                      >
                        {isCopied ? (
                          <>
                            <Check size={11} className="text-green-600" />
                            <span>Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium bg-green-500/12 text-green-700 dark:text-green-300 whitespace-nowrap">
                      <CheckCircle2 size={12} />
                      <span>Selesai</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SLIM INFO STRIP */}
      <div className="liquid-card px-3.5 py-2.5 flex items-start sm:items-center gap-2.5 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand-primary"
          aria-hidden="true"
        />
        <Info size={15} className="text-brand-primary shrink-0 mt-0.5 sm:mt-0" />
        <p className="text-[11px] sm:text-xs text-ink-muted leading-relaxed">
          Klik <span className="font-medium text-ink">WA</span> untuk membuka WhatsApp dengan pesan
          siap kirim, atau <span className="font-medium text-ink">Copy</span> untuk tempel manual.
          Jika nomor kosong, isi kolom{" "}
          <code className="px-1 py-0.5 rounded bg-ink/[0.06] text-ink text-[10px]">no_wa</code> di
          Supabase Table Editor.
        </p>
      </div>
    </div>
  );
}