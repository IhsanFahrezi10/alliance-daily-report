"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { toast } from "sonner";
import { Bell, MessageSquare, Eye, CheckCheck, AtSign } from "lucide-react";

type Notification = {
  id: string;
  type: "comment" | "review" | "chat" | string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationBell({ userId }: { userId: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const fetchNotifs = useCallback(async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (data) setNotifs(data as Notification[]);
  }, [supabase, userId]);

  useEffect(() => {
    fetchNotifs();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifs();
      }
    }, 30000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchNotifs();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [fetchNotifs]);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const markAllRead = async () => {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      toast.error("Gagal tandai: " + error.message);
      return;
    }

    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast.success("Semua notifikasi ditandai dibaca");
  };

  const handleClickNotif = async (notif: Notification) => {
    if (!notif.is_read) {
      await supabase.from("notifications").update({ is_read: true }).eq("id", notif.id);
      setNotifs((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
    }
    if (notif.link) {
      setOpen(false);
      router.push(notif.link);
    }
  };

  const typeMeta = (type: string) => {
    if (type === "comment") {
      return {
        icon: <MessageSquare size={13} />,
        tone: "bg-sky-500/12 text-sky-600 dark:text-sky-300",
      };
    }
    if (type === "review") {
      return {
        icon: <Eye size={13} />,
        tone: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
      };
    }
    if (type === "chat") {
      return {
        icon: <AtSign size={13} />,
        tone: "bg-brand-accent/15 text-brand-primary dark:text-brand-accent",
      };
    }
    return {
      icon: <Bell size={13} />,
      tone: "bg-brand-primary/12 text-brand-primary",
    };
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
          open ? "bg-black/[0.06] dark:bg-white/[0.12]" : "hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
        }`}
        aria-label="Notifikasi"
        aria-expanded={open}
      >
        <Bell size={17} strokeWidth={1.8} className="text-ink/80" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 bg-rose-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center ring-2 ring-white/85 dark:ring-slate-900/90">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="liquid-popover fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-3 w-[calc(100vw-1.5rem)] sm:w-[21.5rem] rounded-xl overflow-hidden z-50 origin-top-right"
          style={{ animation: "dropdown-in 0.16s cubic-bezier(0.16, 1, 0.3, 1)" }}
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-ink">Notifikasi</p>
              {unreadCount > 0 && (
                <span className="text-[11px] font-medium text-brand-primary bg-brand-primary/12 px-2 py-0.5 rounded-full">
                  {unreadCount} baru
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-medium text-brand-primary hover:bg-brand-primary/10 px-2.5 py-1 rounded-full transition-colors flex items-center gap-1"
                title="Tandai semua dibaca"
              >
                <CheckCheck size={13} /> Semua
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto p-1.5">
            {notifs.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="w-11 h-11 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center mx-auto mb-3">
                  <Bell size={20} className="text-ink/35" />
                </div>
                <p className="text-sm font-medium text-ink/60">Belum ada notifikasi</p>
                <p className="text-xs text-ink/40 mt-0.5">Komentar, review & mention muncul di sini</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {notifs.map((n) => {
                  const meta = typeMeta(n.type);
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => handleClickNotif(n)}
                      className={`w-full text-left p-2.5 rounded-2xl transition-colors flex items-start gap-2.5 ${
                        !n.is_read
                          ? "bg-brand-primary/[0.07] hover:bg-brand-primary/[0.11]"
                          : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.tone}`}
                      >
                        {meta.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13px] font-medium text-ink truncate">{n.title}</p>
                          {!n.is_read && (
                            <span className="w-2 h-2 rounded-full bg-brand-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-ink/65 line-clamp-2 leading-relaxed mt-0.5">
                          {n.message}
                        </p>
                        <p className="text-[11px] text-ink/40 mt-1 tabular-nums">
                          {formatDistanceToNow(new Date(n.created_at), {
                            addSuffix: true,
                            locale: localeId,
                          })}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {notifs.length > 0 && (
            <div className="p-2 border-t border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push("/report");
                }}
                className="w-full py-2 rounded-2xl text-xs font-medium text-brand-primary hover:bg-brand-primary/10 transition-colors"
              >
                Lihat semua logbook
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}