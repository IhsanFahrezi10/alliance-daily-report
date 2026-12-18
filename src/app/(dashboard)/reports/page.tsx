import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Eye,
  FileText,
  Filter,
  Pencil,
  Printer,
  RotateCcw,
} from "lucide-react";

const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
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

function parseDateSafe(dateStr: string): Date {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? `${dateStr}T12:00:00Z` : dateStr);
}

function formatSafe(dateStr: string | null | undefined, fmt: Intl.DateTimeFormat): string {
  if (!dateStr) return "—";
  const dt = parseDateSafe(dateStr);
  return Number.isNaN(dt.getTime()) ? "—" : fmt.format(dt);
}

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all";

export default async function AllReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; user?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!myProfile || !["admin", "super_admin"].includes(myProfile.role)) {
    redirect("/dashboard");
  }

  const invalidRange = Boolean(params.from && params.to && params.from > params.to);

  let query = supabase
    .from("reports")
    .select(
      `
      id,
      tanggal,
      user_id,
      report_activities (id)
    `
    )
    .is("deleted_at", null)
    .order("tanggal", { ascending: false });

  if (!invalidRange) {
    if (params.from) query = query.gte("tanggal", params.from);
    if (params.to) query = query.lte("tanggal", params.to);
  }
  if (params.user) query = query.eq("user_id", params.user);

  const [{ data: reportsRaw }, { data: profiles }, { data: departemenList }, { data: users }] =
    await Promise.all([
      invalidRange ? Promise.resolve({ data: [] }) : query,
      supabase.from("profiles").select("id, nama, departemen_id"),
      supabase.from("departemen").select("id, nama"),
      supabase.from("profiles").select("id, nama").order("nama"),
    ]);

  const profileMap = new Map<string, { nama: string; departemen_id: string | null }>();
  profiles?.forEach((p) => {
    profileMap.set(p.id, { nama: p.nama, departemen_id: p.departemen_id });
  });

  const departemenMap = new Map<string, string>();
  departemenList?.forEach((d) => {
    departemenMap.set(d.id, d.nama);
  });

  const reports = (reportsRaw || []).map((r) => {
    const profile = profileMap.get(r.user_id);
    const departemenNama = profile?.departemen_id
      ? departemenMap.get(profile.departemen_id) || "—"
      : "—";

    return {
      ...r,
      user_nama: profile?.nama || "—",
      departemen_nama: departemenNama,
    };
  });

  const hasFilters = Boolean(params.from || params.to || params.user);

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
            Semua Logbook
          </h1>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
            {reports.length} entri
          </span>
        </div>
        <p className="text-xs text-ink-muted mt-0.5">
          Pantau aktivitas harian seluruh peserta magang.
        </p>
      </div>

      {/* SINGLE-ROW FILTER FORM */}
      <form className="liquid-card p-3 sm:p-3.5 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="all-reports-from" className="text-[11px] font-medium text-ink-muted pl-1">
              Dari tanggal
            </label>
            <input
              id="all-reports-from"
              type="date"
              name="from"
              defaultValue={params.from}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>

          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="all-reports-to" className="text-[11px] font-medium text-ink-muted pl-1">
              Sampai tanggal
            </label>
            <input
              id="all-reports-to"
              type="date"
              name="to"
              defaultValue={params.to}
              className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
            />
          </div>

          <div className="lg:col-span-3 space-y-1">
            <label htmlFor="all-reports-user" className="text-[11px] font-medium text-ink-muted pl-1">
              Peserta
            </label>
            <select
              id="all-reports-user"
              name="user"
              defaultValue={params.user || ""}
              className={`${fieldClass} cursor-pointer`}
            >
              <option value="" className="bg-paper text-ink">
                Semua peserta
              </option>
              {users?.map((u) => (
                <option key={u.id} value={u.id} className="bg-paper text-ink">
                  {u.nama}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="liquid-btn-primary flex-1 h-[38px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap"
            >
              <Filter size={14} />
              <span>Terapkan</span>
            </button>
            {hasFilters && (
              <Link
                href="/reports"
                className="h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl text-xs font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors whitespace-nowrap"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </Link>
            )}
          </div>
        </div>

        {invalidRange && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 pl-1">
            <AlertCircle size={13} className="shrink-0" />
            <span>Tanggal &quot;Dari&quot; tidak boleh lebih besar dari &quot;Sampai&quot;.</span>
          </p>
        )}
      </form>

      {/* LIST */}
      {reports.length ? (
        <div className="liquid-card p-1.5 sm:p-2">
          <div className="hidden md:grid grid-cols-12 gap-x-4 px-3.5 py-2 text-[11px] font-medium text-ink-muted border-b border-ink/[0.08]">
            <div className="col-span-6">Tanggal &amp; Peserta</div>
            <div className="col-span-3">Departemen</div>
            <div className="col-span-3 text-right">Aktivitas &amp; Aksi</div>
          </div>

          <div className="divide-y divide-ink/[0.06]">
            {reports.map((r: any) => {
              const count = r.report_activities?.length || 0;
              return (
                <div
                  key={r.id}
                  className="px-3 py-2.5 sm:px-3.5 sm:py-2.5 hover:bg-ink/[0.03] transition-colors grid grid-cols-12 gap-x-4 gap-y-2 md:gap-y-0 items-center"
                >
                  <Link
                    href={`/report/${r.id}`}
                    className="col-span-12 md:col-span-6 flex items-center gap-3 min-w-0 group"
                  >
                    <div className="w-10 h-10 rounded-xl bg-brand-primary/10 text-brand-primary flex flex-col items-center justify-center shrink-0 leading-none">
                      <span className="text-xs font-semibold tabular-nums">
                        {formatSafe(r.tanggal, dayNumFmt)}
                      </span>
                      <span className="text-[10px] opacity-85 mt-0.5">
                        {formatSafe(r.tanggal, monthShortFmt)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] sm:text-sm font-semibold text-ink group-hover:text-brand-primary transition-colors truncate">
                        {r.user_nama}
                      </p>
                      <p className="text-[11px] text-ink-muted flex items-center gap-1.5 truncate mt-0.5">
                        <span>{formatSafe(r.tanggal, weekdayFmt)}</span>
                        <span className="opacity-40">·</span>
                        <span>{formatSafe(r.tanggal, fullDateFmt)}</span>
                        <span className="md:hidden opacity-40">·</span>
                        <span className="md:hidden truncate">{r.departemen_nama}</span>
                      </p>
                    </div>
                  </Link>

                  <div className="hidden md:block md:col-span-3 min-w-0">
                    <p className="text-xs sm:text-[13px] text-ink-muted truncate">
                      {r.departemen_nama}
                    </p>
                  </div>

                  <div className="col-span-12 md:col-span-3 flex items-center justify-between md:justify-end gap-2 pl-13 md:pl-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-ink/[0.05] text-ink/75 text-[11px] font-medium tabular-nums shrink-0">
                      {count} aktivitas
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/report/${r.id}`}
                        title="Lihat"
                        aria-label="Lihat logbook"
                        className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/18 flex items-center justify-center transition-colors"
                      >
                        <Eye size={14} />
                      </Link>
                      <Link
                        href={`/report/${r.id}/edit`}
                        title="Edit"
                        aria-label="Edit logbook"
                        className="w-8 h-8 rounded-lg bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:opacity-80 flex items-center justify-center transition-opacity"
                      >
                        <Pencil size={14} />
                      </Link>
                      <Link
                        href={`/report/${r.id}/print`}
                        title="Cetak PDF"
                        aria-label="Cetak PDF"
                        className="w-8 h-8 rounded-lg bg-green-500/12 text-green-700 dark:text-green-300 hover:opacity-80 flex items-center justify-center transition-opacity"
                      >
                        <Printer size={14} />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="liquid-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <FileText size={20} />
          </div>
          <div>
            <p className="text-sm sm:text-base font-semibold text-ink">
              {invalidRange ? "Rentang tanggal belum valid" : "Tidak ada logbook untuk filter ini"}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              {invalidRange
                ? "Pastikan tanggal awal lebih kecil atau sama dengan tanggal akhir."
                : "Coba ubah rentang tanggal atau pilih peserta lain."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}