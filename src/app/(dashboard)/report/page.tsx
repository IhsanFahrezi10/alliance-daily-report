import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import ReportListClient from "./report-list-client";

export default async function ReportListPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: reportsRaw } = await supabase
    .from("reports")
    .select(
      `
      id,
      tanggal,
      created_at,
      attendance,
      kendala,
      lesson_learned,
      catatan,
      report_activities (id, status, deskripsi),
      report_reviews (id, reviewed_at)
    `
    )
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("tanggal", { ascending: false });

  const reportsWithReview = (reportsRaw || []).map((r: any) => {
    const rawReview = Array.isArray(r.report_reviews)
      ? r.report_reviews[0]
      : r.report_reviews;
    return {
      id: r.id,
      tanggal: r.tanggal,
      created_at: r.created_at,
      attendance: r.attendance || "Present",
      kendala: r.kendala,
      lesson_learned: r.lesson_learned,
      catatan: r.catatan,
      report_activities: Array.isArray(r.report_activities) ? r.report_activities : [],
      review: rawReview ? { id: rawReview.id, reviewed_at: rawReview.reviewed_at } : null,
    };
  });

  return <ReportListClient reports={reportsWithReview} />;
}