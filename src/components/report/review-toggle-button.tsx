"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { CheckCheck, Loader2, RotateCcw } from "lucide-react";

export default function ReviewToggleButton({
  reportId,
  initialReviewId,
  reviewerName,
  reviewedAt,
}: {
  reportId: string;
  initialReviewId: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
}) {
  void reviewerName;
  void reviewedAt;

  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [reviewId, setReviewId] = useState(initialReviewId);
  const [loading, setLoading] = useState(false);

  const isReviewed = !!reviewId;

  const handleToggle = async () => {
    setLoading(true);

    if (isReviewed && reviewId) {
      const { error } = await supabase.from("report_reviews").delete().eq("id", reviewId);
      setLoading(false);

      if (error) {
        toast.error("Gagal batalin: " + error.message);
        return;
      }

      setReviewId(null);
      toast.success("Tanda tinjau dibatalkan");
      router.refresh();
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        toast.error("Sesi habis, login ulang");
        return;
      }

      const { data, error } = await supabase
        .from("report_reviews")
        .insert({ report_id: reportId, reviewed_by: user.id })
        .select("id")
        .single();

      setLoading(false);

      if (error) {
        toast.error("Gagal tandai: " + error.message);
        return;
      }

      setReviewId(data.id);
      toast.success("Logbook ditandai sudah ditinjau");
      router.refresh();
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      className={`w-full flex items-center justify-center gap-2 py-3.5 px-5 text-sm font-medium transition-colors disabled:opacity-60 ${
        isReviewed
          ? "bg-ink/[0.04] text-ink/75 hover:bg-ink/[0.08]"
          : "bg-brand-primary text-white hover:bg-brand-hover"
      }`}
    >
      {loading ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          <span>Memproses...</span>
        </>
      ) : isReviewed ? (
        <>
          <RotateCcw size={15} />
          <span>Batal tinjau</span>
        </>
      ) : (
        <>
          <CheckCheck size={15} />
          <span>Tandai sudah ditinjau</span>
        </>
      )}
    </button>
  );
}