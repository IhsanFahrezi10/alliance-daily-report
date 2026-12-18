"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { Loader2, MessageSquare, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

type Comment = {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
  author: { nama: string; role: string } | { nama: string; role: string }[] | null;
};

const commentDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

function formatCommentDate(dateStr: string): string {
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "—" : commentDateFmt.format(dt);
}

function getAuthor(c: Comment): { nama: string; role: string } {
  if (!c.author) return { nama: "—", role: "" };
  if (Array.isArray(c.author)) {
    return c.author[0] || { nama: "—", role: "" };
  }
  return c.author;
}

export default function CommentsSection({
  reportId,
  currentUserId,
  currentUserRole,
  initialComments,
}: {
  reportId: string;
  currentUserId: string;
  currentUserRole: string;
  initialComments: Comment[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [comments, setComments] = useState(initialComments);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  const canComment = ["admin", "super_admin", "hr_approver"].includes(currentUserRole);
  const canDelete = (authorId: string) => authorId === currentUserId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setLoading(true);

    const { data, error } = await supabase
      .from("report_comments")
      .insert({
        report_id: reportId,
        author_id: currentUserId,
        content: content.trim(),
      })
      .select("*, author:author_id (nama, role)")
      .single();

    setLoading(false);

    if (error) {
      toast.error("Gagal kirim komentar: " + error.message);
      return;
    }

    setComments((prev) => [...prev, data as Comment]);
    setContent("");
    toast.success("Komentar terkirim");
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus komentar ini?")) return;

    const { error } = await supabase.from("report_comments").delete().eq("id", id);

    if (error) {
      toast.error("Gagal hapus: " + error.message);
      return;
    }

    setComments((prev) => prev.filter((c) => c.id !== id));
    toast.success("Komentar dihapus");
    router.refresh();
  };

  return (
    <section className="liquid-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
            <MessageSquare size={15} />
          </span>
          <h2 className="text-sm sm:text-base font-semibold text-ink">Komentar &amp; feedback</h2>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-ink/[0.04] text-xs font-medium text-ink/70 tabular-nums">
          {comments.length} komentar
        </span>
      </div>

      {/* Comment list */}
      {comments.length > 0 ? (
        <div className="space-y-2.5">
          {comments.map((c) => {
            const author = getAuthor(c);
            const initial = author.nama?.charAt(0)?.toUpperCase() || "?";

            return (
              <div
                key={c.id}
                className="rounded-2xl bg-ink/[0.03] border border-ink/10 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-brand-primary/12 text-brand-primary text-xs font-semibold flex items-center justify-center shrink-0">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-ink truncate">
                          {author.nama}
                        </span>
                        {author.role && (
                          <span className="px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[10px] font-medium capitalize">
                            {author.role.replace(/_/g, " ")}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {formatCommentDate(c.created_at)}
                      </p>
                    </div>
                  </div>

                  {canDelete(c.author_id) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-red-600 bg-red-50 hover:opacity-80 transition-opacity shrink-0"
                      title="Hapus komentar"
                      aria-label="Hapus komentar"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap break-words pl-10">
                  {c.content}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-ink/[0.025] border border-dashed border-ink/12 p-8 text-center space-y-1.5">
          <MessageSquare size={20} className="mx-auto text-ink/30" />
          <p className="text-sm font-medium text-ink/70">Belum ada komentar</p>
          <p className="text-xs text-ink-muted">Feedback dari HR atau mentor akan tampil di sini.</p>
        </div>
      )}

      {/* Form — khusus staff */}
      {canComment && (
        <form onSubmit={handleSubmit} className="pt-4 border-t border-ink/10 space-y-3">
          <label htmlFor="comment-content" className="text-xs font-medium text-ink/75 pl-1 block">
            Beri komentar
          </label>
          <textarea
            id="comment-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder="Tulis feedback untuk intern ini..."
            className="w-full rounded-2xl bg-ink/[0.04] border border-ink/12 p-3.5 text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all resize-y leading-relaxed"
            disabled={loading}
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || !content.trim()}
              className="liquid-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Mengirim...</span>
                </>
              ) : (
                <>
                  <Send size={14} />
                  <span>Kirim komentar</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}