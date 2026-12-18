"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { reportSchema, ReportInput } from "@/lib/validations/report-schema";
import { createClient } from "@/lib/supabase/client";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquareText,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import Link from "next/link";
import { useDraftAutosave } from "@/hooks/use-draft-autosave";

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 px-3 text-xs sm:text-sm text-ink focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all";
const textareaClass =
  "w-full rounded-xl bg-ink/[0.04] border border-ink/12 p-3 text-xs sm:text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all resize-y leading-relaxed";

export default function EditReportPage() {
  const router = useRouter();
  const params = useParams();
  const reportId = params.id as string;
  const supabase = useMemo(() => createClient(), []);
  const [loadingData, setLoadingData] = useState(true);
  const [showDraftBanner, setShowDraftBanner] = useState(true);
  const [draftReady, setDraftReady] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ReportInput>({
    resolver: zodResolver(reportSchema),
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "activities",
  });

  // Load existing report
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await supabase
        .from("reports")
        .select(`*, report_activities (*)`)
        .eq("id", reportId)
        .single();

      if (!active) return;

      if (error || !data) {
        toast.error("Gagal memuat logbook: " + error?.message);
        setLoadingData(false);
        return;
      }

      const activities = (data.report_activities || [])
        .sort((a: any, b: any) => (a.urutan || 0) - (b.urutan || 0))
        .map((a: any) => ({
          deskripsi: a.deskripsi,
          status: a.status,
        }));

      reset({
        tanggal: data.tanggal,
        attendance: data.attendance || "Present",
        lesson_learned: data.lesson_learned || "",
        challenges: data.kendala || "",
        catatan: data.catatan || "",
        activities: activities.length ? activities : [{ deskripsi: "", status: "selesai" }],
      });

      setLoadingData(false);
      setDraftReady(true);
    };

    load();
    return () => {
      active = false;
    };
  }, [reportId, reset, supabase]);

  // Draft autosave — key per report
  const watchedValues = watch();
  const draftKey = `draft-report-edit-${reportId}`;
  const { draft, savedAt, clearDraft, checked } = useDraftAutosave(draftKey, watchedValues);

  const handleRestore = () => {
    if (draft?.values) {
      reset(draft.values);
      setShowDraftBanner(false);
      toast.success("Draft berhasil di-restore");
    }
  };

  const handleIgnoreDraft = () => {
    clearDraft();
    setShowDraftBanner(false);
    toast.info("Draft dihapus");
  };

  const onSubmit = async (data: ReportInput) => {
    const { error: reportErr } = await supabase
      .from("reports")
      .update({
        tanggal: data.tanggal,
        attendance: data.attendance,
        lesson_learned: data.lesson_learned || null,
        kendala: data.challenges || null,
        catatan: data.catatan || null,
      })
      .eq("id", reportId);

    if (reportErr) {
      toast.error("Gagal update logbook: " + reportErr.message);
      return;
    }

    const { error: delErr } = await supabase
      .from("report_activities")
      .delete()
      .eq("report_id", reportId);

    if (delErr) {
      toast.error("Gagal update aktivitas: " + delErr.message);
      return;
    }

    const activities = data.activities.map((a, i) => ({
      report_id: reportId,
      deskripsi: a.deskripsi,
      status: a.status,
      urutan: i,
    }));

    const { error: actErr } = await supabase.from("report_activities").insert(activities);

    if (actErr) {
      toast.error("Gagal simpan aktivitas: " + actErr.message);
      return;
    }

    clearDraft();

    toast.success("Logbook berhasil diupdate!");
    router.push(`/report/${reportId}`);
    router.refresh();
  };

  if (loadingData) {
    return (
      <div className="liquid-card p-12 min-h-[20rem] flex flex-col items-center justify-center gap-2.5 text-center">
        <Loader2 size={22} className="animate-spin text-brand-primary" />
        <p className="text-xs sm:text-sm font-medium text-ink-muted">Memuat data logbook...</p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* SLIM DRAFT BANNER */}
      {draftReady && checked && draft && showDraftBanner && (
        <div className="liquid-card px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-brand-primary"
            aria-hidden="true"
          />
          <div className="flex items-center gap-2.5 min-w-0">
            <RotateCcw size={15} className="text-brand-primary shrink-0" />
            <p className="text-xs text-ink-muted leading-snug">
              <strong className="font-semibold text-ink">Draft edit ditemukan</strong> — perubahan
              belum tersimpan dari{" "}
              {draft.savedAt
                ? formatDistanceToNow(new Date(draft.savedAt), {
                    addSuffix: true,
                    locale: localeId,
                  })
                : ""}
              . Lanjutkan?
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
            <button
              type="button"
              onClick={handleRestore}
              className="liquid-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium"
            >
              <RotateCcw size={12} />
              <span>Restore</span>
            </button>
            <button
              type="button"
              onClick={handleIgnoreDraft}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-medium text-ink/75 bg-ink/[0.05] hover:bg-ink/[0.09] transition-colors"
            >
              <X size={12} />
              <span>Abaikan</span>
            </button>
          </div>
        </div>
      )}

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
              Edit Logbook
            </h1>
            {savedAt && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700">
                <CheckCircle2 size={11} />
                Draft{" "}
                {formatDistanceToNow(savedAt, {
                  addSuffix: true,
                  locale: localeId,
                })}
              </span>
            )}
          </div>
          <p className="text-xs text-ink-muted mt-0.5">Perbarui rincian aktivitas atau catatan refleksi.</p>
        </div>
      </div>

      {/* 12-COLUMN DESKTOP BENTO FORM */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        {/* LEFT COLUMN: INFO HARI + AKTIVITAS */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* INFO HARI */}
          <section className="liquid-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-ink/[0.08]">
              <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <Calendar size={14} />
              </span>
              <h2 className="text-sm font-semibold text-ink">Info hari</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="edit-tanggal" className="text-[11px] font-medium text-ink-muted pl-1">
                  Tanggal
                </label>
                <input
                  id="edit-tanggal"
                  type="date"
                  {...register("tanggal")}
                  className={`${fieldClass} tabular-nums dark:[color-scheme:dark]`}
                />
                {errors.tanggal && (
                  <p className="text-red-600 text-[11px] pl-1">{errors.tanggal.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-attendance"
                  className="text-[11px] font-medium text-ink-muted pl-1"
                >
                  Kehadiran
                </label>
                <select
                  id="edit-attendance"
                  {...register("attendance")}
                  className={`${fieldClass} cursor-pointer`}
                >
                  <option value="Present" className="bg-paper text-ink">
                    Hadir (Present)
                  </option>
                  <option value="Excused" className="bg-paper text-ink">
                    Izin (Excused)
                  </option>
                  <option value="Sick" className="bg-paper text-ink">
                    Sakit (Sick)
                  </option>
                </select>
                {errors.attendance && (
                  <p className="text-red-600 text-[11px] pl-1">{errors.attendance.message}</p>
                )}
              </div>
            </div>
          </section>

          {/* AKTIVITAS */}
          <section className="liquid-card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-ink/[0.08]">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                  <FileText size={14} />
                </span>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-ink">Aktivitas harian</h2>
                  <span className="px-2 py-0.5 rounded-full bg-ink/[0.05] text-[10px] font-medium text-ink-muted tabular-nums">
                    {fields.length}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => append({ deskripsi: "", status: "selesai" })}
                className="liquid-btn-primary h-[32px] inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-medium shrink-0"
              >
                <Plus size={13} strokeWidth={2.4} />
                <span>Tambah</span>
              </button>
            </div>

            {errors.activities && (
              <p className="text-red-600 text-xs px-1">{errors.activities.message}</p>
            )}

            <div className="space-y-2.5">
              {fields.map((field, idx) => (
                <div
                  key={field.id}
                  className="rounded-2xl bg-ink/[0.03] border border-ink/10 p-3.5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                      <span className="w-6 h-6 rounded-lg bg-brand-primary/12 text-brand-primary text-[11px] font-semibold flex items-center justify-center tabular-nums">
                        {idx + 1}
                      </span>
                      Kegiatan {idx + 1}
                    </span>

                    <div className="flex items-center gap-2">
                      <select
                        id={`edit-activity-status-${idx}`}
                        aria-label={`Status kegiatan ${idx + 1}`}
                        {...register(`activities.${idx}.status`)}
                        className="h-[32px] rounded-xl bg-ink/[0.05] border border-ink/12 px-2.5 text-xs font-medium text-ink focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all cursor-pointer"
                      >
                        <option value="selesai" className="bg-paper text-ink">
                          Selesai
                        </option>
                        <option value="on_progress" className="bg-paper text-ink">
                          Progress
                        </option>
                        <option value="pending" className="bg-paper text-ink">
                          Pending
                        </option>
                      </select>

                      {fields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => remove(idx)}
                          aria-label={`Hapus kegiatan ${idx + 1}`}
                          title="Hapus kegiatan"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 bg-red-50 hover:opacity-80 transition-opacity shrink-0"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`edit-activity-desc-${idx}`} className="sr-only">
                      Deskripsi kegiatan {idx + 1}
                    </label>
                    <textarea
                      id={`edit-activity-desc-${idx}`}
                      {...register(`activities.${idx}.deskripsi`)}
                      rows={3}
                      placeholder="Ceritakan detail kegiatanmu di sini... (bisa multi-baris)"
                      className={textareaClass}
                    />
                    {errors.activities?.[idx]?.deskripsi?.message && (
                      <p className="text-red-600 text-[11px] pl-1 mt-1">
                        {errors.activities[idx]?.deskripsi?.message}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (STICKY): REFLEKSI + SUBMIT BAR */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4 min-w-0">
          <section className="liquid-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-ink/[0.08]">
              <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <MessageSquareText size={14} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-ink leading-tight">Catatan refleksi</h2>
                <p className="text-[11px] text-ink-muted">Ringkasan pembelajaran atau kendala.</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="edit-lesson" className="text-[11px] font-medium text-ink-muted pl-1">
                  Lesson learned
                </label>
                <textarea
                  id="edit-lesson"
                  {...register("lesson_learned")}
                  rows={3}
                  placeholder="Apa yang kamu pelajari hari ini?"
                  className={textareaClass}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="edit-challenges"
                  className="text-[11px] font-medium text-ink-muted pl-1"
                >
                  Challenges / kendala
                </label>
                <textarea
                  id="edit-challenges"
                  {...register("challenges")}
                  rows={3}
                  placeholder="Ada kendala atau tantangan hari ini?"
                  className={textareaClass}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-catatan" className="text-[11px] font-medium text-ink-muted pl-1">
                  Catatan lain
                </label>
                <textarea
                  id="edit-catatan"
                  {...register("catatan")}
                  rows={2}
                  placeholder="Hal lain yang perlu dicatat..."
                  className={textareaClass}
                />
              </div>
            </div>
          </section>

          {/* SUBMIT BAR */}
          <div className="liquid-card p-3.5 sm:p-4 flex flex-col-reverse sm:flex-row lg:flex-col-reverse gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="h-[38px] w-full inline-flex items-center justify-center px-5 rounded-full text-xs sm:text-sm font-medium text-ink/80 bg-ink/[0.05] hover:bg-ink/[0.09] border border-ink/10 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="liquid-btn-primary h-[40px] w-full inline-flex items-center justify-center gap-2 px-5 rounded-full text-xs sm:text-sm font-medium disabled:opacity-60"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{isSubmitting ? "Menyimpan..." : "Update logbook"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}