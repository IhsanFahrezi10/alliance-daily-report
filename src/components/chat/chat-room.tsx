"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDown,
  Check,
  Copy,
  MessagesSquare,
  Search,
  SmilePlus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import ChatInput from "./chat-input";
import InternMembersList from "./intern-members-list";
import { InternProfile } from "./mention-popup";

export type ChatMessage = {
  id: string;
  user_id: string;
  content: string;
  mentions?: string[];
  reactions?: Record<string, string[]>;
  created_at: string;
  author?: {
    id: string;
    nama: string;
    avatar_url?: string | null;
    departemen?: { nama: string } | null;
  } | null;
  isPending?: boolean;
};

type Props = {
  initialMessages: ChatMessage[];
  interns: InternProfile[];
  currentUserId: string;
  currentUserName: string;
  initialNeedsSetup?: boolean;
};

const QUICK_REACTION_EMOJIS = ["👍", "❤️", "🔥", "😂", "👏", "🚀"];

const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });
const timeFmt = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});
const fullDayFmt = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatTimeWIB(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "--:--";
  return timeFmt.format(d).replace(".", ":");
}

export default function ChatRoom({
  initialMessages,
  interns,
  currentUserId,
  currentUserName,
  initialNeedsSetup = false,
}: Props) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [needsSetup, setNeedsSetup] = useState(initialNeedsSetup);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchMobile, setShowSearchMobile] = useState(false);
  const [showMembersMobile, setShowMembersMobile] = useState(false);
  const [showMembersDesktop, setShowMembersDesktop] = useState(true);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [activeMessageAction, setActiveMessageAction] = useState<string | null>(null);
  const [insertSignal, setInsertSignal] = useState<{ id: number; text: string } | null>(null);

  const [dayKeys] = useState(() => {
    const now = new Date();
    const today = dateKeyFmt.format(now);
    const yesterday = dateKeyFmt.format(new Date(now.getTime() - 86400000));
    return { today, yesterday };
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const internsRef = useRef(interns);

  useEffect(() => {
    internsRef.current = interns;
  }, [interns]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Compiled regex for accurate @mention (longest names first) + URL detection
  const tokenRegex = useMemo(() => {
    const names = [...interns]
      .map((i) => i.nama.trim())
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp);

    if (!names.length) {
      return /(https?:\/\/[^\s]+)/g;
    }
    return new RegExp(
      `(@(?:${names.join("|")})(?=$|[\\s.,!?;:()\\[\\]]))|(https?:\\/\\/[^\\s]+)`,
      "gi"
    );
  }, [interns]);

  const meMentionRegex = useMemo(() => {
    const trimmed = currentUserName.trim();
    if (!trimmed) return null;
    return new RegExp(`@${escapeRegExp(trimmed)}(?=$|[\\s.,!?;:()\\[\\]])`, "i");
  }, [currentUserName]);

  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const isNearBottom = () => {
    const el = containerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  };

  useEffect(() => {
    scrollToBottom("auto");
  }, []);

  const handleScroll = () => {
    setShowScrollBottom(!isNearBottom());
  };

  // Realtime subscription + polling fallback
  useEffect(() => {
    const channel = supabase
      .channel("intern-chat-room")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "intern_messages" },
        (payload: any) => {
          const newRow = payload.new;
          if (!newRow || newRow.deleted_at) return;

          const shouldScroll = isNearBottom() || newRow.user_id === currentUserId;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newRow.id)) return prev;

            const author = internsRef.current.find((i) => i.id === newRow.user_id);
            const enriched: ChatMessage = {
              ...newRow,
              author: author
                ? {
                    id: author.id,
                    nama: author.nama,
                    avatar_url: author.avatar_url,
                    departemen: author.departemen_nama
                      ? { nama: author.departemen_nama }
                      : null,
                  }
                : null,
            };
            return [...prev, enriched];
          });
          if (shouldScroll) {
            setTimeout(() => scrollToBottom(), 50);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "intern_messages" },
        (payload: any) => {
          const updated = payload.new;
          if (!updated) return;
          if (updated.deleted_at) {
            setMessages((prev) => prev.filter((m) => m.id !== updated.id));
            return;
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === updated.id ? { ...m, ...updated, author: m.author } : m
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "intern_messages" },
        (payload: any) => {
          const old = payload.old;
          if (!old) return;
          setMessages((prev) => prev.filter((m) => m.id !== old.id));
        }
      )
      .on("broadcast", { event: "new_message" }, ({ payload }: any) => {
        if (!payload) return;
        const shouldScroll = isNearBottom() || payload.user_id === currentUserId;
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.id)) return prev;
          return [...prev, payload];
        });
        if (shouldScroll) {
          setTimeout(() => scrollToBottom(), 50);
        }
      })
      .subscribe();

    channelRef.current = channel;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch("/api/chat/messages");
        const json = await res.json();
        if (json.needsSetup) {
          setNeedsSetup(true);
        } else if (Array.isArray(json.messages)) {
          setNeedsSetup(false);
          setMessages((prev) => {
            const ids = new Set(prev.map((m) => m.id));
            const fresh = json.messages.filter((m: ChatMessage) => !ids.has(m.id));
            if (fresh.length === 0) return prev;
            return [...prev, ...fresh].sort(
              (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
            );
          });
        }
      } catch {
        // ignore background poll error
      }
    }, 8000);

    return () => {
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [supabase, currentUserId]);

  const handleSendMessage = async (content: string, mentions: string[]): Promise<boolean> => {
    const tempId = `temp-${Date.now()}`;
    const myProfile = interns.find((i) => i.id === currentUserId);

    const optimisticMsg: ChatMessage = {
      id: tempId,
      user_id: currentUserId,
      content,
      mentions,
      reactions: {},
      created_at: new Date().toISOString(),
      isPending: true,
      author: {
        id: currentUserId,
        nama: currentUserName,
        avatar_url: myProfile?.avatar_url,
        departemen: myProfile?.departemen_nama
          ? { nama: myProfile.departemen_nama }
          : null,
      },
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => scrollToBottom(), 20);

    try {
      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, mentions }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.needsSetup) {
          setNeedsSetup(true);
        }
        toast.error(data.error || "Gagal mengirim pesan");
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        return false;
      }

      const confirmedMsg = data.message || optimisticMsg;
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...confirmedMsg, isPending: false } : m))
      );

      try {
        await channelRef.current?.send({
          type: "broadcast",
          event: "new_message",
          payload: confirmedMsg,
        });
      } catch {
        // best-effort broadcast
      }

      return true;
    } catch {
      toast.error("Gagal terhubung ke server");
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      return false;
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    setActiveMessageAction(null);

    let prevReactions: Record<string, string[]> | undefined;
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId) return msg;
        prevReactions = msg.reactions;
        const currentReactions = { ...(msg.reactions || {}) };
        const users = [...(currentReactions[emoji] || [])];
        const idx = users.indexOf(currentUserId);
        if (idx > -1) {
          users.splice(idx, 1);
        } else {
          users.push(currentUserId);
        }
        if (users.length === 0) {
          delete currentReactions[emoji];
        } else {
          currentReactions[emoji] = users;
        }
        return { ...msg, reactions: currentReactions };
      })
    );

    const rollback = () => {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === messageId ? { ...msg, reactions: prevReactions } : msg))
      );
    };

    try {
      const res = await fetch("/api/chat/react", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, emoji }),
      });
      if (!res.ok) {
        rollback();
        const err = await res.json();
        toast.error(err.error || "Gagal memberi reaksi");
      }
    } catch {
      rollback();
      toast.error("Gagal terhubung ke server");
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    setActiveMessageAction(null);
    if (!window.confirm("Hapus pesan ini?")) return;

    const deletedMsg = messages.find((m) => m.id === messageId);
    setMessages((prev) => prev.filter((m) => m.id !== messageId));

    const restore = () => {
      if (!deletedMsg) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === deletedMsg.id)) return prev;
        return [...prev, deletedMsg].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      });
    };

    try {
      const res = await fetch(`/api/chat/messages?id=${messageId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        restore();
        const err = await res.json();
        toast.error(err.error || "Gagal menghapus pesan");
      } else {
        toast.success("Pesan dihapus");
      }
    } catch {
      restore();
      toast.error("Gagal terhubung ke server");
    }
  };

  const handleCopySql = async () => {
    const sql = `-- Jalankan di Supabase SQL Editor
CREATE TABLE IF NOT EXISTS public.intern_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  mentions JSONB DEFAULT '[]'::jsonb,
  reactions JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_intern_messages_created_at ON public.intern_messages (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_intern_messages_user_id ON public.intern_messages (user_id);
ALTER TABLE public.intern_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Interns can read chat messages" ON public.intern_messages FOR SELECT USING (deleted_at IS NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('user', 'super_admin', 'admin')));
CREATE POLICY "Interns can insert chat messages" ON public.intern_messages FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('user', 'super_admin', 'admin')));
CREATE POLICY "Interns can delete own messages" ON public.intern_messages FOR DELETE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.role = 'super_admin'));
ALTER PUBLICATION supabase_realtime ADD TABLE public.intern_messages;`;

    try {
      await navigator.clipboard.writeText(sql);
      setCopiedSql(true);
      toast.success("Query SQL disalin ke clipboard");
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedSql(false), 2500);
    } catch {
      toast.error("Gagal menyalin query SQL");
    }
  };

  const renderMessageContent = (text: string, inOwnBubble: boolean): ReactNode => {
    const nodes: ReactNode[] = [];
    const re = new RegExp(tokenRegex.source, tokenRegex.flags);
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    while ((match = re.exec(text)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(<span key={`t-${keyIdx++}`}>{text.slice(lastIndex, match.index)}</span>);
      }
      const token = match[0];

      if (token.startsWith("@")) {
        const cleanName = token.slice(1).toLowerCase();
        const isMe = cleanName === currentUserName.trim().toLowerCase();
        nodes.push(
          <span
            key={`m-${keyIdx++}`}
            className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-semibold ${
              inOwnBubble
                ? "bg-white/20 text-white"
                : isMe
                  ? "bg-amber-500/20 text-amber-800 dark:text-amber-200 ring-1 ring-amber-500/35"
                  : "bg-brand-primary/12 text-brand-primary"
            }`}
          >
            {token}
          </span>
        );
      } else {
        nodes.push(
          <a
            key={`u-${keyIdx++}`}
            href={token}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline break-all ${
              inOwnBubble
                ? "text-white hover:opacity-85"
                : "text-brand-primary hover:opacity-80"
            }`}
          >
            {token}
          </a>
        );
      }

      lastIndex = re.lastIndex;
    }

    if (lastIndex < text.length) {
      nodes.push(<span key={`t-${keyIdx++}`}>{text.slice(lastIndex)}</span>);
    }

    return nodes.length > 0 ? nodes : text;
  };

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        (m.author?.nama && m.author.nama.toLowerCase().includes(q))
    );
  }, [messages, searchQuery]);

  const groupedMessages = useMemo(() => {
    const groups: { dateKey: string; dateLabel: string; items: ChatMessage[] }[] = [];
    for (const msg of filteredMessages) {
      const d = new Date(msg.created_at);
      const valid = !Number.isNaN(d.getTime());
      const dateKey = valid ? dateKeyFmt.format(d) : "unknown";
      let dateLabel = valid ? fullDayFmt.format(d) : "Tanggal tidak diketahui";
      if (dateKey === dayKeys.today) dateLabel = "Hari Ini";
      else if (dateKey === dayKeys.yesterday) dateLabel = "Kemarin";

      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.dateKey === dateKey) {
        lastGroup.items.push(msg);
      } else {
        groups.push({ dateKey, dateLabel, items: [msg] });
      }
    }
    return groups;
  }, [filteredMessages, dayKeys]);

  return (
    <div className="liquid-card flex flex-col h-[calc(100dvh-11.25rem)] sm:h-[calc(100dvh-11.75rem)] md:h-[calc(100dvh-12.25rem)] min-h-[460px] overflow-hidden relative">
      {/* HEADER */}
      <div className="px-3.5 sm:px-4 py-2.5 border-b border-ink/10 bg-paper flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-primary text-white flex items-center justify-center shrink-0 shadow-sm">
            <MessagesSquare size={15} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-ink truncate leading-tight">
                Chat Global Intern
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-semibold shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-[11px] text-ink-muted truncate hidden sm:block">
              {interns.length} rekan intern · Tag pakai @ · Kirim reaksi emoji
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative hidden md:block w-52 lg:w-64">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari pesan..."
              className="w-full h-[34px] pl-8 pr-8 text-xs rounded-full bg-ink/[0.04] border border-ink/12 text-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 placeholder:text-ink/35 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSearchMobile((v) => !v)}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors md:hidden ${
              showSearchMobile || searchQuery
                ? "bg-brand-primary text-white"
                : "bg-ink/[0.05] border border-ink/10 text-ink/75 hover:bg-ink/[0.09]"
            }`}
            title="Cari pesan"
            aria-label="Cari pesan"
          >
            <Search size={14} />
          </button>

          {/* Toggle mobile/tablet drawer */}
          <button
            type="button"
            onClick={() => setShowMembersMobile((v) => !v)}
            aria-pressed={showMembersMobile}
            className={`lg:hidden inline-flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-medium transition-colors ${
              showMembersMobile
                ? "bg-brand-primary text-white shadow-sm"
                : "bg-ink/[0.05] border border-ink/10 text-ink/80 hover:bg-ink/[0.09]"
            }`}
            title="Daftar rekan intern"
          >
            <Users size={13} />
            <span className="tabular-nums">{interns.length}</span>
          </button>

          {/* Toggle desktop docked panel */}
          <button
            type="button"
            onClick={() => setShowMembersDesktop((v) => !v)}
            aria-pressed={showMembersDesktop}
            className={`hidden lg:inline-flex items-center justify-center gap-1.5 h-[34px] px-3 rounded-full text-xs font-medium transition-colors ${
              showMembersDesktop
                ? "bg-brand-primary/12 text-brand-primary border border-brand-primary/25"
                : "bg-ink/[0.05] border border-ink/10 text-ink/80 hover:bg-ink/[0.09]"
            }`}
            title="Tampilkan / sembunyikan daftar rekan"
          >
            <Users size={13} />
            <span className="tabular-nums">{interns.length} Teman</span>
          </button>
        </div>
      </div>

      {/* MOBILE SEARCH BAR */}
      {showSearchMobile && (
        <div className="md:hidden px-3 py-2 bg-paper border-b border-ink/10 flex items-center gap-2 shrink-0">
          <div className="relative flex-1">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik kata kunci pesan..."
              autoFocus
              className="w-full h-[34px] pl-8 pr-8 text-xs rounded-full bg-ink/[0.04] border border-ink/12 text-ink focus:border-brand-primary focus:outline-none placeholder:text-ink/35"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setShowSearchMobile(false);
              setSearchQuery("");
            }}
            className="px-2.5 py-1.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink hover:bg-ink/[0.06] shrink-0"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SETUP WARNING BANNER */}
      {needsSetup && (
        <div className="bg-amber-500/12 border-b border-amber-500/25 px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
          <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle size={15} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong className="font-semibold">Setup diperlukan:</strong> tabel{" "}
              <code className="px-1 py-0.5 rounded bg-ink/[0.08] font-mono text-[10px]">
                intern_messages
              </code>{" "}
              belum ada di Supabase.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySql}
            className="inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full px-3.5 py-1.5 text-xs font-medium shrink-0 transition-colors"
          >
            {copiedSql ? (
              <>
                <Check size={12} />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={12} />
                <span>Salin SQL</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* BODY: MESSAGES + DOCKED/DRAWER MEMBERS */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <div
          ref={containerRef}
          onScroll={handleScroll}
          onClick={() => setActiveMessageAction(null)}
          className="flex-1 min-w-0 overflow-y-auto px-3.5 py-3 sm:px-5 sm:py-3.5 space-y-4"
        >
          {/* Compact Welcome Strip */}
          <div className="rounded-2xl bg-brand-primary/[0.06] border border-brand-primary/15 px-3.5 py-2.5 flex items-center justify-center gap-2 text-center max-w-lg mx-auto">
            <Sparkles size={14} className="text-brand-primary shrink-0" />
            <p className="text-[11px] sm:text-xs text-ink-muted leading-snug">
              Ketik <strong className="text-brand-primary">@</strong> untuk tag teman dan ketuk
              pesan untuk memberi reaksi emoji.
            </p>
          </div>

          {/* Grouped Messages */}
          {groupedMessages.map((group) => (
            <div key={group.dateKey} className="space-y-3">
              {/* Date divider */}
              <div className="flex items-center gap-3 my-1.5">
                <div className="flex-1 h-px bg-ink/10" />
                <span className="rounded-full bg-ink/[0.05] text-ink-muted px-2.5 py-0.5 text-[10px] font-medium shrink-0">
                  {group.dateLabel}
                </span>
                <div className="flex-1 h-px bg-ink/10" />
              </div>

              {group.items.map((msg) => {
                const isMe = msg.user_id === currentUserId;
                const authorName = msg.author?.nama || "Anak Intern";
                const authorDept = msg.author?.departemen?.nama || "Magang";
                const initial = authorName.charAt(0).toUpperCase();
                const avatar = msg.author?.avatar_url;
                const timeStr = formatTimeWIB(msg.created_at);
                const isActionActive = activeMessageAction === msg.id;
                const amIMentioned = Boolean(!isMe && meMentionRegex?.test(msg.content));

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 group/msg ${
                      isMe ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    {/* Avatar */}
                    <div className="shrink-0 mt-0.5">
                      {avatar ? (
                        <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-ink/10">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={avatar}
                            alt={authorName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${
                            isMe
                              ? "bg-brand-primary text-white"
                              : "bg-brand-primary/12 text-brand-primary"
                          }`}
                        >
                          {initial}
                        </div>
                      )}
                    </div>

                    {/* Bubble Container */}
                    <div
                      className={`max-w-[85%] sm:max-w-[74%] flex flex-col gap-0.5 ${
                        isMe ? "items-end" : "items-start"
                      }`}
                    >
                      {/* Meta */}
                      <div
                        className={`flex items-center gap-1.5 flex-wrap ${
                          isMe ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span className="text-[11px] font-semibold text-ink">
                          {isMe ? "Kamu" : authorName}
                        </span>
                        <span className="rounded-full bg-ink/[0.05] text-ink-muted px-1.5 py-0.5 text-[9px] font-medium">
                          {authorDept}
                        </span>
                        <span className="text-[10px] text-ink-muted tabular-nums">{timeStr}</span>
                        {msg.isPending && (
                          <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 animate-pulse">
                            Mengirim...
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMessageAction(isActionActive ? null : msg.id);
                          }}
                          className="sm:hidden text-ink/40 hover:text-ink p-0.5 rounded-full transition-colors"
                          title="Beri reaksi atau opsi"
                          aria-label="Opsi pesan"
                        >
                          <SmilePlus size={13} />
                        </button>
                      </div>

                      {/* Message Bubble */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMessageAction(isActionActive ? null : msg.id);
                        }}
                        className={`relative px-3.5 py-2 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words transition-all cursor-pointer ${
                          isMe
                            ? "bg-brand-primary text-white rounded-2xl rounded-tr-md shadow-sm"
                            : amIMentioned
                              ? "bg-amber-500/12 border border-amber-500/35 text-ink rounded-2xl rounded-tl-md"
                              : "bg-ink/[0.05] border border-ink/10 text-ink rounded-2xl rounded-tl-md"
                        }`}
                      >
                        {renderMessageContent(msg.content, isMe)}

                        {/* Reaction / Action Bar */}
                        <div
                          className={`absolute top-0 -translate-y-1/2 transition-all bg-paper border border-ink/12 rounded-full shadow-[var(--popover-shadow)] px-2 py-0.5 flex items-center gap-0.5 z-10 ${
                            isMe ? "left-1" : "right-1"
                          } ${
                            isActionActive
                              ? "opacity-100 scale-100 pointer-events-auto"
                              : "opacity-0 scale-95 pointer-events-none sm:group-hover/msg:opacity-100 sm:group-hover/msg:scale-100 sm:group-hover/msg:pointer-events-auto"
                          }`}
                        >
                          {QUICK_REACTION_EMOJIS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReaction(msg.id, emoji);
                              }}
                              className="text-sm hover:scale-125 active:scale-110 transition-transform p-1 rounded-full"
                              title={`Beri reaksi ${emoji}`}
                            >
                              {emoji}
                            </button>
                          ))}
                          {isMe && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteMessage(msg.id);
                              }}
                              className="text-ink/50 hover:text-red-600 dark:hover:text-red-400 p-1.5 ml-0.5 border-l border-ink/12 pl-2 rounded-r-full transition-colors"
                              title="Hapus pesan"
                              aria-label="Hapus pesan"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Reactions Chips */}
                      {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                        <div
                          className={`flex items-center gap-1 flex-wrap pt-0.5 ${
                            isMe ? "justify-end" : "justify-start"
                          }`}
                        >
                          {Object.entries(msg.reactions).map(([emoji, users]) => {
                            if (!users || users.length === 0) return null;
                            const hasReacted = users.includes(currentUserId);

                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleReaction(msg.id, emoji);
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-full border transition-colors ${
                                  hasReacted
                                    ? "bg-brand-primary/15 border-brand-primary/40 text-brand-primary font-semibold"
                                    : "bg-ink/[0.04] border-ink/12 text-ink/80 hover:bg-ink/[0.08]"
                                }`}
                                title={`${users.length} orang`}
                              >
                                <span>{emoji}</span>
                                <span className="text-[10px] tabular-nums">{users.length}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {filteredMessages.length === 0 && (
            <div className="p-10 text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
                <MessagesSquare size={20} />
              </div>
              <p className="text-sm font-semibold text-ink">
                {searchQuery ? "Tidak ada pesan yang cocok" : "Belum ada pesan"}
              </p>
              <p className="text-xs text-ink-muted">
                {searchQuery
                  ? "Coba gunakan kata kunci lain."
                  : "Jadilah yang pertama menyapa rekan magang!"}
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Scroll to bottom button */}
        {showScrollBottom && (
          <button
            type="button"
            onClick={() => scrollToBottom()}
            className={`liquid-btn-primary absolute bottom-3.5 right-3.5 ${
              showMembersDesktop ? "lg:right-[17rem] xl:right-[19rem]" : "sm:right-5"
            } w-9 h-9 rounded-full flex items-center justify-center shadow-[var(--popover-shadow)] z-20`}
            title="Lihat pesan terbaru"
            aria-label="Lihat pesan terbaru"
          >
            <ArrowDown size={15} />
          </button>
        )}

        {/* Mobile/Tablet Backdrop */}
        {showMembersMobile && (
          <div
            className="fixed inset-0 bg-ink/40 z-40 lg:hidden transition-opacity"
            onClick={() => setShowMembersMobile(false)}
          />
        )}

        {/* Mobile/Tablet Drawer */}
        {showMembersMobile && (
          <div className="fixed inset-y-0 right-0 z-50 lg:hidden h-full shadow-[var(--popover-shadow)]">
            <InternMembersList
              interns={interns}
              currentUserId={currentUserId}
              onClose={() => setShowMembersMobile(false)}
              onTagIntern={(intern) => {
                setShowMembersMobile(false);
                setInsertSignal({ id: Date.now(), text: `@${intern.nama} ` });
              }}
            />
          </div>
        )}

        {/* Desktop Docked Members Panel */}
        {showMembersDesktop && (
          <div className="hidden lg:block h-full shrink-0">
            <InternMembersList
              interns={interns}
              currentUserId={currentUserId}
              onTagIntern={(intern) => {
                setInsertSignal({ id: Date.now(), text: `@${intern.nama} ` });
              }}
            />
          </div>
        )}
      </div>

      {/* INPUT BAR */}
      <ChatInput
        interns={interns}
        onSendMessage={handleSendMessage}
        disabled={false}
        insertSignal={insertSignal}
      />
    </div>
  );
}