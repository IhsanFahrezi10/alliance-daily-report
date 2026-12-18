import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Lightbulb,
  ListChecks,
  Pencil,
  Printer,
  StickyNote,
  User,
} from "lucide-react";
import CommentsSection from "@/components/report/comments-section";
import ReviewToggleButton from "@/components/report/review-toggle-button";

const titleDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const reviewDateFmt = new Intl.DateTimeFormat("id-ID", {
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

function getAttendanceMeta(attendance?: string | null) {
  if (attendance === "Excused") {
    return { label: "Izin", dot: "bg-orange-500", pill: "bg-orange-50 text-orange-700" };
  }
  if (attendance === "Sick") {
    return { label: "Sakit", dot: "bg-red-500", pill: "bg-red-50 text-red-600" };
  }
  return { label: "Hadir", dot: "bg-green-500", pill: "bg-green-50 text-green-700" };
}

const statusMeta: Record<
  string,
  { label: string; pill: string; Icon: typeof CheckCircle2 }
> = {
  selesai: {
    label: "Selesai",
    pill: "bg-green-50 text-green-700",
    Icon: CheckCircle2,
  },
  on_progress: {
    label: "Progress",
    pill: "bg-orange-50 text-orange-700",
    Icon: Clock,
  },
  pending: {
    label: "Pending",
    pill: "bg-ink/[0.06] text-ink/70",
    Icon: Circle,
  },
};

export default async function ViewReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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

  const isHrApprover = myProfile?.role === "hr_approver";

  const { data: reportRaw } = await supabase
    .from("reports")
    .select(
      `
      *,
      profiles:user_id (
        nama,
        role,
        mentor_nama,
        departemen:departemen_id (nama)
      ),
      report_activities (*)
    `
    )
    .eq("id", id)
    .single();

  if (!reportRaw) notFound();
  const report = reportRaw as any;

  const { data: reviewRow } = await supabase
    .from("report_reviews")
    .select("id, reviewed_at, reviewed_by, notes")
    .eq("report_id", id)
    .maybeSingle();

  let reviewerName: string | null = null;
  if (reviewRow?.reviewed_by) {
    const { data: reviewerProfile } = await supabase
      .from("profiles")
      .select("nama")
      .eq("id", reviewRow.reviewed_by)
      .single();
    reviewerName = reviewerProfile?.nama || null;
  }

  const { data: commentsData } = await supabase
    .from("report_comments")
    .select("id, content, created_at, author_id, author:author_id (nama, role)")
    .eq("report_id", id)
    .order("created_at", { ascending: true });

  const comments = commentsData || [];

  const activities = Array.isArray(report.report_activities)
    ? [...report.report_activities].sort((a: any, b: any) => (a.urutan || 0) - (b.urutan || 0))
    : [];

  const reportDate = parseDateSafe(report.tanggal);
  const titleDate = Number.isNaN(reportDate.getTime())
    ? report.tanggal
    : titleDateFmt.format(reportDate);
  const tanggalFormatted = Number.isNaN(reportDate.getTime())
    ? report.tanggal
    : fullDateFmt.format(reportDate);

  const prof = report.profiles;
  const departemenName = Array.isArray(prof?.departemen)
    ? prof.departemen[0]?.nama || "—"
    : prof?.departemen?.nama || "—";

  const attendance = getAttendanceMeta(report.attendance);

  let reviewedAtFormatted = "";
  if (reviewRow?.reviewed_at) {
    const revDate = new Date(reviewRow.reviewed_at);
    reviewedAtFormatted = Number.isNaN(revDate.getTime()) ? "" : reviewDateFmt.format(revDate);
  }

  const reflectionCount =
    (report.lesson_learned ? 1 : 0) + (report.kendala ? 1 : 0) + (report.catatan ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* COMPACT 1-ROW HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={isHrApprover ? "/reviews" : "/report"}
            aria-label="Kembali"
            className="w-9 h-9 rounded-full liquid-pill flex items-center justify-center text-ink/75 hover:text-brand-primary transition-colors shrink-0"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight truncate">
                {titleDate}
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${attendance.pill}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${attendance.dot}`} />
                {attendance.label}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-ink/[0.05] text-[10px] font-medium text-ink/60 tabular-nums shrink-0 hidden sm:inline">
                #{report.id?.slice(0, 8) || "—"}
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5 truncate">Detail logbook harian</p>
          </div>
        </div>

        {!isHrApprover && (
          <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
            <Link
              href={`/report/${report.id}/edit`}
              className="h-[38px] inline-flex items-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors"
            >
              <Pencil size={14} />
              <span>Edit</span>
            </Link>
            <Link
              href={`/report/${report.id}/print`}
              className="liquid-btn-primary h-[38px] inline-flex items-center gap-1.5 px-4 rounded-full text-xs sm:text-sm font-medium"
            >
              <Printer size={14} />
              <span>Cetak PDF</span>
            </Link>
          </div>
        )}
      </div>

      {/* 2-COLUMN DESKTOP BENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: AKTIVITAS + CATATAN REFLEKSI */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <section className="liquid-card p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ink/[0.08]">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                  <ListChecks size={14} />
                </span>
                <h2 className="text-sm font-semibold text-ink">Aktivitas</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-ink/[0.04] text-[11px] font-medium text-ink/70 tabular-nums">
                {activities.length} entri
              </span>
            </div>

            {activities.length ? (
              <div className="space-y-2.5">
                {activities.map((a: any, idx: number) => {
                  const meta = statusMeta[a.status] || statusMeta.pending;
                  const Icon = meta.Icon;
                  const waktuText = typeof a.waktu === "string" ? a.waktu.slice(0, 5) : "";

                  return (
                    <div
                      key={a.id}
                      className="rounded-2xl bg-ink/[0.03] border border-ink/10 p-3.5 flex items-start gap-3"
                    >
                      <span className="w-7 h-7 rounded-lg bg-brand-primary/12 text-brand-primary text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            {waktuText && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ink/[0.05] text-[10px] font-medium text-ink/75 tabular-nums">
                                <Clock size={10} />
                                {waktuText}
                              </span>
                            )}
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${meta.pill}`}
                          >
                            <Icon size={10} strokeWidth={2.2} />
                            {meta.label}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                          {a.deskripsi}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-sm text-ink-muted py-8">Tidak ada aktivitas tercatat</p>
            )}
          </section>

          {reflectionCount > 0 && (
            <section className="liquid-card p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 pb-2.5 border-b border-ink/[0.08]">
                <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                  <StickyNote size={14} />
                </span>
                <h2 className="text-sm font-semibold text-ink">Catatan refleksi</h2>
              </div>

              <div
                className={`grid grid-cols-1 gap-2.5 ${
                  reflectionCount >= 2 ? "sm:grid-cols-2" : ""
                }`}
              >
                {report.lesson_learned && (
                  <div className="rounded-2xl bg-ink/[0.03] border border-ink/10 p-3.5 space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary">
                      <Lightbulb size={13} />
                      <span>Lesson learned</span>
                    </p>
                    <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                      {report.lesson_learned}
                    </p>
                  </div>
                )}

                {report.kendala && (
                  <div className="rounded-2xl bg-ink/[0.03] border border-ink/10 p-3.5 space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
                      <AlertTriangle size={13} />
                      <span>Challenges / kendala</span>
                    </p>
                    <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                      {report.kendala}
                    </p>
                  </div>
                )}

                {report.catatan && (
                  <div
                    className={`rounded-2xl bg-ink/[0.03] border border-ink/10 p-3.5 space-y-1 ${
                      reflectionCount === 3 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                      <StickyNote size={13} />
                      <span>Catatan lain</span>
                    </p>
                    <p className="text-xs sm:text-sm text-ink leading-relaxed whitespace-pre-wrap break-words">
                      {report.catatan}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT: INFO & STATUS REVIEW + KOMENTAR */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <section className="liquid-card p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              <div className="rounded-xl bg-ink/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted shrink-0">
                  <User size={12} className="text-brand-primary" />
                  <span>Nama</span>
                </p>
                <p className="text-xs sm:text-sm font-semibold text-ink truncate text-right">
                  {prof?.nama || "—"}
                </p>
              </div>

              <div className="rounded-xl bg-ink/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted shrink-0">
                  <Building2 size={12} className="text-brand-primary" />
                  <span>Departemen</span>
                </p>
                <p className="text-xs sm:text-sm font-medium text-ink truncate text-right">
                  {departemenName}
                </p>
              </div>

              <div className="rounded-xl bg-ink/[0.04] px-3.5 py-2.5 flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-1 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted shrink-0">
                  <Calendar size={12} className="text-brand-primary" />
                  <span>Tanggal</span>
                </p>
                <p className="text-xs sm:text-sm font-medium text-ink truncate text-right">
                  {tanggalFormatted}
                </p>
              </div>
            </div>

            {reviewRow ? (
              <div className="rounded-xl bg-green-50 px-3.5 py-2.5 flex items-start gap-2 text-green-700">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                <div className="min-w-0 text-xs">
                  <p className="font-semibold">Sudah ditinjau</p>
                  <p className="opacity-80 mt-0.5">
                    oleh {reviewerName || "HR Approver"}
                    {reviewedAtFormatted ? ` · ${reviewedAtFormatted}` : ""}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-orange-50 px-3.5 py-2.5 flex items-start gap-2 text-orange-700">
                <Clock size={15} className="shrink-0 mt-0.5" />
                <div className="min-w-0 text-xs">
                  <p className="font-semibold">Belum ditinjau</p>
                  <p className="opacity-85 mt-0.5">Menunggu review dari HR Approver</p>
                </div>
              </div>
            )}

            {isHrApprover && (
              <div className="flex rounded-xl overflow-hidden border border-ink/10">
                <ReviewToggleButton
                  reportId={report.id}
                  initialReviewId={reviewRow?.id || null}
                  reviewerName={reviewerName}
                  reviewedAt={reviewedAtFormatted || null}
                />
              </div>
            )}
          </section>

          <CommentsSection
            reportId={report.id}
            currentUserId={user.id}
            currentUserRole={(myProfile as any)?.role || "user"}
            initialComments={comments as any}
          />
        </div>
      </div>
    </div>
  );
}