"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  History,
  Info,
  MessageSquare,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

type AuditLog = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  description: string | null;
  metadata: any;
  created_at: string;
  user_id: string | null;
  user_nama: string;
  user_role: string | null;
  user_batch: number | null;
};

type UserOption = { id: string; nama: string };

type ActionFilter =
  | "all"
  | "create"
  | "update"
  | "delete"
  | "restore"
  | "review"
  | "unreview"
  | "comment"
  | "delete_comment"
  | "permanent_delete";

const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const fullDateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function toDateKey(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "" : dateKeyFmt.format(dt);
}

function formatDateTimeSafe(dateStr: string): string {
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "—" : fullDateTimeFmt.format(dt);
}

const actionMeta: Record<
  string,
  { label: string; icon: typeof FileText; tone: string }
> = {
  create: {
    label: "Buat",
    icon: Plus,
    tone: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  },
  update: {
    label: "Edit",
    icon: Pencil,
    tone: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  delete: {
    label: "Hapus",
    icon: Trash2,
    tone: "bg-red-500/12 text-red-600 dark:text-red-400",
  },
  restore: {
    label: "Pulihkan",
    icon: RotateCcw,
    tone: "bg-green-500/12 text-green-700 dark:text-green-300",
  },
  review: {
    label: "Ditinjau",
    icon: CheckCircle2,
    tone: "bg-green-500/12 text-green-700 dark:text-green-300",
  },
  unreview: {
    label: "Batal tinjau",
    icon: RotateCcw,
    tone: "bg-orange-500/12 text-orange-700 dark:text-orange-300",
  },
  comment: {
    label: "Komentar",
    icon: MessageSquare,
    tone: "bg-purple-500/12 text-purple-700 dark:text-purple-300",
  },
  delete_comment: {
    label: "Hapus komentar",
    icon: Trash2,
    tone: "bg-red-500/12 text-red-600 dark:text-red-400",
  },
  permanent_delete: {
    label: "Hapus permanen",
    icon: Trash2,
    tone: "bg-red-500/20 text-red-700 dark:text-red-300",
  },
};

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 px-3 text-xs sm:text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all";

export default function AuditListClient({
  logs,
  users,
}: {
  logs: AuditLog[];
  users: UserOption[];
}) {
  const [mounted, setMounted] = useState(false);
  const [actionFilter, setActionFilter] = useState<ActionFilter>("all");
  const [userFilter, setUserFilter] = useState("");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== "all" && l.action !== actionFilter) return false;
      if (userFilter && l.user_id !== userFilter) return false;

      if (q) {
        const matches =
          l.user_nama.toLowerCase().includes(q) ||
          (l.description || "").toLowerCase().includes(q);
        if (!matches) return false;
      }

      if (dateFrom || dateTo) {
        const key = toDateKey(l.created_at);
        if (!key) return false;
        if (dateFrom && key < dateFrom) return false;
        if (dateTo && key > dateTo) return false;
      }

      return true;
    });
  }, [logs, actionFilter, userFilter, search, dateFrom, dateTo]);

  const activeFilterCount =
    (actionFilter !== "all" ? 1 : 0) +
    (userFilter ? 1 : 0) +
    (search.trim() ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  const invalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const resetFilters = () => {
    setActionFilter("all");
    setUserFilter("");
    setSearch("");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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
                Audit Log
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
                {logs.length} log
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5 truncate">
              Rekam jejak otomatis seluruh aktivitas penting di sistem.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 pl-12 sm:pl-0 shrink-0">
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            <span className="text-ink font-semibold">{filteredLogs.length}</span> / {logs.length} tampil
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-red-600 dark:text-red-400 bg-red-500/12 hover:opacity-80 transition-opacity"
            >
              <X size={12} />
              <span>Reset ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* SINGLE-ROW FILTER BAR */}
      <section className="liquid-card p-3 sm:p-3.5 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-2 lg:col-span-4 space-y-1">
            <label htmlFor="audit-search" className="text-[11px] font-medium text-ink-muted pl-1">
              Cari nama / deskripsi
            </label>
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
              />
              <input
                id="audit-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ketik kata kunci aktivitas..."
                className={`${fieldClass} pl-9 pr-8`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.08] transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="audit-action" className="text-[11px] font-medium text-ink-muted pl-1">
              Aksi
            </label>
            <select
              id="audit-action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value as ActionFilter)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="all" className="bg-paper text-ink">
                Semua aksi
              </option>
              <option value="create" className="bg-paper text-ink">
                Buat
              </option>
              <option value="update" className="bg-paper text-ink">
                Edit
              </option>
              <option value="delete" className="bg-paper text-ink">
                Hapus
              </option>
              <option value="restore" className="bg-paper text-ink">
                Pulihkan
              </option>
              <option value="review" className="bg-paper text-ink">
                Ditinjau
              </option>
              <option value="unreview" className="bg-paper text-ink">
                Batal tinjau
              </option>
              <option value="comment" className="bg-paper text-ink">
                Komentar
              </option>
              <option value="delete_comment" className="bg-paper text-ink">
                Hapus komentar
              </option>
              <option value="permanent_delete" className="bg-paper text-ink">
                Hapus permanen
              </option>
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="audit-user" className="text-[11px] font-medium text-ink-muted pl-1">
              User
            </label>
            <select
              id="audit-user"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" className="bg-paper text-ink">
                Semua user
              </option>
              {users.map((u) => (
                <option key={u.id} value={u.id} className="bg-paper text-ink">
                  {u.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="audit-from" className="text-[11px] font-medium text-ink-muted pl-1">
              Dari
            </label>
            <input
              id="audit-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label htmlFor="audit-to" className="text-[11px] font-medium text-ink-muted pl-1">
              Sampai
            </label>
            <input
              id="audit-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>
        </div>

        {invalidRange && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 pl-1">
            <AlertCircle size={13} className="shrink-0" />
            <span>Tanggal &quot;Dari&quot; tidak boleh lebih besar dari &quot;Sampai&quot;.</span>
          </p>
        )}
      </section>

      {/* LIST */}
      {filteredLogs.length === 0 ? (
        <div className="liquid-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <History size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">
              {logs.length === 0 ? "Belum ada aktivitas tercatat" : "Tidak ada log yang cocok"}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {logs.length === 0
                ? "Setiap perubahan logbook, review, dan komentar akan muncul di sini."
                : "Coba ubah filter atau kata kunci pencarian."}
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
          {filteredLogs.map((log) => {
            const meta = actionMeta[log.action] || {
              label: log.action,
              icon: FileText,
              tone: "bg-ink/[0.06] text-ink/75",
            };
            const Icon = meta.icon;
            const isStaff = log.user_role === "admin" || log.user_role === "super_admin";
            const absoluteTime = formatDateTimeSafe(log.created_at);
            const createdDate = new Date(log.created_at);
            const relativeTime =
              mounted && !Number.isNaN(createdDate.getTime())
                ? formatDistanceToNow(createdDate, {
                    addSuffix: true,
                    locale: localeId,
                  })
                : absoluteTime;

            return (
              <div
                key={log.id}
                className="px-2.5 py-2.5 sm:px-3.5 sm:py-2.5 first:rounded-t-2xl last:rounded-b-2xl hover:bg-ink/[0.03] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${meta.tone}`}
                  >
                    <Icon size={14} strokeWidth={2.2} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[13px] font-semibold text-ink truncate">{log.user_nama}</p>
                      {isStaff && log.user_role && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-medium capitalize">
                          {log.user_role === "super_admin" ? (
                            <ShieldCheck size={10} />
                          ) : (
                            <Shield size={10} />
                          )}
                          {log.user_role.replace(/_/g, " ")}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium ${meta.tone}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <p className="text-xs text-ink/80 leading-snug break-words mt-0.5">
                      {log.description || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-2.5 pl-11 md:pl-0 shrink-0 text-[11px] text-ink-muted">
                  <span title={absoluteTime} className="tabular-nums whitespace-nowrap">
                    {relativeTime}
                  </span>
                  {log.entity_type === "report" && log.entity_id && (
                    <Link
                      href={`/report/${log.entity_id}`}
                      className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-full bg-brand-primary/10 text-brand-primary font-medium hover:bg-brand-primary/18 transition-colors whitespace-nowrap"
                    >
                      <span>Detail</span>
                      <ArrowUpRight size={12} />
                    </Link>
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
          Tercatat <span className="font-medium text-ink">otomatis</span> oleh trigger database ·
          menampilkan <span className="font-medium text-ink">200 log terbaru</span> (buat, edit,
          hapus, pulihkan, tinjau, dan komentar). Gunakan filter tanggal untuk riwayat lebih lama.
        </p>
      </div>
    </div>
  );
}