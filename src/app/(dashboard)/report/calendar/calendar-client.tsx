"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from "lucide-react";

type ReportItem = {
  id: string;
  tanggal: string;
  is_reviewed: boolean;
};

type YearMonth = {
  year: number;
  month: number; // 0-11
};

const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const monthTitleFmt = new Intl.DateTimeFormat("id-ID", {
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

const weekdays = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function toDateKey(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "" : dateKeyFmt.format(dt);
}

function shiftMonth(ym: YearMonth, delta: number): YearMonth {
  const dt = new Date(Date.UTC(ym.year, ym.month + delta, 1, 12, 0, 0));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
}

function getCurrentMonthWIB(): YearMonth {
  const [y, m] = dateKeyFmt.format(new Date()).split("-").map(Number);
  return { year: y, month: m - 1 };
}

export default function CalendarClient({ reports }: { reports: ReportItem[] }) {
  const [todayKey] = useState(() => dateKeyFmt.format(new Date()));
  const [currentMonthKey] = useState<YearMonth>(() => getCurrentMonthWIB());
  const [viewMonth, setViewMonth] = useState<YearMonth>(() => getCurrentMonthWIB());

  const isCurrentMonth =
    viewMonth.year === currentMonthKey.year && viewMonth.month === currentMonthKey.month;

  // Map YYYY-MM-DD → report
  const reportMap = useMemo(() => {
    const map = new Map<string, ReportItem>();
    for (const r of reports) {
      const key = toDateKey(r.tanggal);
      if (key) map.set(key, r);
    }
    return map;
  }, [reports]);

  // Generate grid kalender (Senin - Minggu) bebas drift zona waktu
  const calendarCells = useMemo(() => {
    const { year, month } = viewMonth;
    const first = new Date(Date.UTC(year, month, 1, 12, 0, 0));
    const startDay = first.getUTCDay();
    const startOffset = startDay === 0 ? 6 : startDay - 1;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0, 12, 0, 0)).getUTCDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells: {
      dateKey: string;
      dayNum: number;
      inMonth: boolean;
      fullLabel: string;
    }[] = [];

    for (let i = 0; i < totalCells; i++) {
      const dt = new Date(Date.UTC(year, month, 1 - startOffset + i, 12, 0, 0));
      cells.push({
        dateKey: dateKeyFmt.format(dt),
        dayNum: dt.getUTCDate(),
        inMonth: dt.getUTCFullYear() === year && dt.getUTCMonth() === month,
        fullLabel: fullDateFmt.format(dt),
      });
    }

    return cells;
  }, [viewMonth]);

  // Stats bulan aktif berbasis prefix YYYY-MM
  const monthStats = useMemo(() => {
    const monthPrefix = `${viewMonth.year}-${String(viewMonth.month + 1).padStart(2, "0")}`;
    let total = 0;
    let reviewed = 0;
    for (const r of reports) {
      const key = toDateKey(r.tanggal);
      if (key.startsWith(monthPrefix)) {
        total++;
        if (r.is_reviewed) reviewed++;
      }
    }
    return { total, reviewed, pending: total - reviewed };
  }, [viewMonth, reports]);

  const monthTitle = useMemo(() => {
    const dt = new Date(Date.UTC(viewMonth.year, viewMonth.month, 1, 12, 0, 0));
    return monthTitleFmt.format(dt);
  }, [viewMonth]);

  const reviewPercent =
    monthStats.total > 0 ? Math.round((monthStats.reviewed / monthStats.total) * 100) : 0;

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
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
                Kalender Logbook
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
                {monthStats.total} logbook
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              Pantau konsistensi pengisian dan status review tiap bulan.
            </p>
          </div>
        </div>

        <Link
          href="/report/new"
          className="liquid-btn-primary h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium shrink-0 self-start sm:self-auto ml-12 sm:ml-0"
        >
          <Plus size={15} strokeWidth={2.4} />
          <span>Isi logbook</span>
        </Link>
      </div>

      {/* 12-COL SPLIT: CALENDAR (9) + SUMMARY & LEGEND (3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* SUMMARY SIDEBAR (top on mobile, right on desktop) */}
        <aside className="lg:col-span-3 order-1 lg:order-2 space-y-3 min-w-0">
          <div className="liquid-card p-3.5 sm:p-4 space-y-3">
            <div className="hidden lg:flex items-center justify-between gap-2 pb-2 border-b border-ink/[0.08]">
              <p className="text-xs font-semibold text-ink capitalize truncate">{monthTitle}</p>
              <span className="text-[11px] font-semibold text-brand-primary tabular-nums">
                {reviewPercent}%
              </span>
            </div>

            <div className="grid grid-cols-3 lg:grid-cols-1 gap-2">
              <div className="rounded-xl bg-ink/[0.04] px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-ink-muted truncate">Bulan ini</p>
                  <p className="text-xl lg:text-2xl font-semibold text-ink tabular-nums leading-tight mt-0.5">
                    {monthStats.total}
                  </p>
                </div>
                <span className="hidden sm:flex w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary items-center justify-center shrink-0">
                  <CalendarDays size={15} />
                </span>
              </div>

              <div className="rounded-xl bg-green-50/70 px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-green-700/80 truncate">Ditinjau</p>
                  <p className="text-xl lg:text-2xl font-semibold text-green-700 tabular-nums leading-tight mt-0.5">
                    {monthStats.reviewed}
                  </p>
                </div>
                <span className="hidden sm:flex w-8 h-8 rounded-lg bg-green-100/80 text-green-700 items-center justify-center shrink-0">
                  <CheckCircle2 size={15} />
                </span>
              </div>

              <div className="rounded-xl bg-orange-50/70 px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-orange-700/80 truncate">Belum</p>
                  <p className="text-xl lg:text-2xl font-semibold text-orange-700 tabular-nums leading-tight mt-0.5">
                    {monthStats.pending}
                  </p>
                </div>
                <span className="hidden sm:flex w-8 h-8 rounded-lg bg-orange-100/80 text-orange-700 items-center justify-center shrink-0">
                  <Clock size={15} />
                </span>
              </div>
            </div>

            {/* Review progress bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-ink-muted">Progres review</span>
                <span className="font-semibold text-ink tabular-nums">{reviewPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-ink/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all duration-300"
                  style={{ width: `${reviewPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="liquid-card p-3.5 sm:p-4 space-y-2.5 hidden lg:block">
            <p className="text-xs font-semibold text-ink">Keterangan</p>
            <div className="space-y-2 text-xs text-ink-muted">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={12} strokeWidth={2.3} />
                </span>
                <span>Sudah ditinjau</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-orange-50 text-orange-700 flex items-center justify-center shrink-0">
                  <Clock size={12} strokeWidth={2.3} />
                </span>
                <span>Belum ditinjau</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-ink/[0.03] ring-2 ring-brand-primary shrink-0" />
                <span>Hari ini</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-ink/[0.03] border border-ink/10 shrink-0" />
                <span>Belum diisi</span>
              </div>
            </div>
            <p className="text-[11px] text-ink-muted pt-2 border-t border-ink/[0.08] leading-relaxed">
              Klik tanggal yang terisi untuk membuka detail logbook.
            </p>
          </div>
        </aside>

        {/* CALENDAR CARD */}
        <section className="liquid-card lg:col-span-9 order-2 lg:order-1 p-3.5 sm:p-5 space-y-3 min-w-0">
          {/* Month navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setViewMonth((m) => shiftMonth(m, -1))}
              aria-label="Bulan sebelumnya"
              className="w-9 h-9 rounded-full bg-ink/[0.04] hover:bg-ink/[0.09] border border-ink/10 flex items-center justify-center text-ink/80 transition-colors shrink-0"
            >
              <ChevronLeft size={17} />
            </button>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-semibold text-ink capitalize">
                {monthTitle}
              </h2>
              <button
                type="button"
                onClick={() => setViewMonth(currentMonthKey)}
                aria-pressed={isCurrentMonth}
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                  isCurrentMonth
                    ? "bg-ink/[0.05] text-ink-muted"
                    : "bg-brand-primary/12 text-brand-primary hover:bg-brand-primary hover:text-white"
                }`}
              >
                Hari ini
              </button>
            </div>

            <button
              type="button"
              onClick={() => setViewMonth((m) => shiftMonth(m, 1))}
              aria-label="Bulan berikutnya"
              className="w-9 h-9 rounded-full bg-ink/[0.04] hover:bg-ink/[0.09] border border-ink/10 flex items-center justify-center text-ink/80 transition-colors shrink-0"
            >
              <ChevronRight size={17} />
            </button>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1.5">
            {weekdays.map((day) => (
              <div key={day} className="py-1 text-center text-[11px] font-medium text-ink-muted">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {calendarCells.map((cell) => {
              if (!cell.inMonth) {
                return (
                  <div
                    key={cell.dateKey}
                    className="aspect-square sm:aspect-auto sm:h-19 lg:h-[5.25rem] rounded-xl sm:rounded-2xl p-1.5 sm:p-2.5 flex items-start justify-center sm:justify-start opacity-25 select-none"
                  >
                    <span className="text-xs font-medium text-ink tabular-nums">
                      {cell.dayNum}
                    </span>
                  </div>
                );
              }

              const report = reportMap.get(cell.dateKey);
              const hasReport = Boolean(report);
              const isReviewed = Boolean(report?.is_reviewed);
              const isToday = cell.dateKey === todayKey;

              const surfaceClass = hasReport
                ? isReviewed
                  ? "bg-green-50 text-green-700 hover:brightness-95"
                  : "bg-orange-50 text-orange-700 hover:brightness-95"
                : "bg-ink/[0.025] text-ink/55";

              const todayClass = isToday ? "ring-2 ring-brand-primary" : "border border-ink/[0.06]";

              const inner = (
                <>
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs sm:text-sm leading-none tabular-nums ${
                        isToday
                          ? "font-bold text-brand-primary"
                          : hasReport
                            ? "font-semibold"
                            : "font-medium"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {isToday && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>

                  {hasReport ? (
                    <div className="flex items-center justify-center sm:justify-start gap-1 mt-auto w-full">
                      {isReviewed ? (
                        <>
                          <CheckCircle2 size={13} strokeWidth={2.2} className="shrink-0" />
                          <span className="hidden md:inline text-[10px] font-medium truncate">
                            Ditinjau
                          </span>
                        </>
                      ) : (
                        <>
                          <Clock size={13} strokeWidth={2.2} className="shrink-0" />
                          <span className="hidden md:inline text-[10px] font-medium truncate">
                            Belum
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="h-3 mt-auto" aria-hidden="true" />
                  )}
                </>
              );

              const tileClass = `aspect-square sm:aspect-auto sm:h-19 lg:h-[5.25rem] rounded-xl sm:rounded-2xl p-1.5 sm:p-2.5 flex flex-col items-center sm:items-start justify-between transition-all ${surfaceClass} ${todayClass}`;

              if (report) {
                const statusText = isReviewed ? "sudah ditinjau" : "belum ditinjau";
                return (
                  <Link
                    key={cell.dateKey}
                    href={`/report/${report.id}`}
                    title={`${cell.fullLabel} — ${statusText}`}
                    aria-label={`${cell.fullLabel} — ${statusText}`}
                    className={`${tileClass} cursor-pointer`}
                  >
                    {inner}
                  </Link>
                );
              }

              return (
                <div
                  key={cell.dateKey}
                  aria-label={`${cell.fullLabel} — belum diisi`}
                  className={tileClass}
                >
                  {inner}
                </div>
              );
            })}
          </div>

          {/* Mobile/Tablet Legend */}
          <div className="lg:hidden pt-3 border-t border-ink/10 flex items-center gap-x-4 gap-y-2 flex-wrap text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-green-50 text-green-700 flex items-center justify-center">
                <CheckCircle2 size={10} strokeWidth={2.4} />
              </span>
              <span>Ditinjau</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-md bg-orange-50 text-orange-700 flex items-center justify-center">
                <Clock size={10} strokeWidth={2.4} />
              </span>
              <span>Belum</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-ink/[0.03] ring-2 ring-brand-primary" />
              <span>Hari ini</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded-sm bg-ink/[0.03] border border-ink/10" />
              <span>Kosong</span>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}