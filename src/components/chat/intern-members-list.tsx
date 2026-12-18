"use client";

import { useMemo, useState } from "react";
import { AtSign, Lock, Search, Users, X } from "lucide-react";
import { InternProfile } from "./mention-popup";

type Props = {
  interns: InternProfile[];
  currentUserId: string;
  onTagIntern?: (intern: InternProfile) => void;
  onClose?: () => void;
};

export default function InternMembersList({
  interns,
  currentUserId,
  onTagIntern,
  onClose,
}: Props) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return interns;
    return interns.filter(
      (i) =>
        i.nama.toLowerCase().includes(q) ||
        (i.departemen_nama && i.departemen_nama.toLowerCase().includes(q))
    );
  }, [interns, search]);

  return (
    <aside className="h-full flex flex-col bg-paper lg:bg-ink/[0.02] border-l border-ink/10 w-72 lg:w-64 xl:w-72 max-w-[85vw]">
      {/* Header */}
      <div className="p-3 border-b border-ink/10 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6.5 h-6.5 rounded-lg bg-brand-primary/12 text-brand-primary flex items-center justify-center shrink-0">
              <Users size={13} />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-ink truncate">Rekan intern</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="rounded-full bg-brand-primary/10 text-brand-primary px-2 py-0.5 text-[10px] font-medium tabular-nums">
              {interns.length}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.06] lg:hidden transition-colors"
                aria-label="Tutup panel"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={12}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink/40"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari teman atau divisi..."
            className="w-full h-[34px] pl-8 pr-7 text-xs rounded-xl bg-ink/[0.04] border border-ink/12 text-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 placeholder:text-ink/35 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.08]"
            >
              <X size={11} />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        {filtered.map((intern) => {
          const isMe = intern.id === currentUserId;
          const initial = intern.nama.charAt(0).toUpperCase();

          return (
            <div
              key={intern.id}
              className={`rounded-xl px-2 py-2 flex items-center justify-between gap-2 transition-colors group ${
                isMe ? "bg-brand-primary/[0.07]" : "hover:bg-ink/[0.04]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="relative shrink-0">
                  {intern.avatar_url ? (
                    <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-ink/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={intern.avatar_url}
                        alt={intern.nama}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-brand-primary/12 text-brand-primary flex items-center justify-center text-[11px] font-semibold">
                      {initial}
                    </div>
                  )}
                  <span
                    className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-paper"
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink truncate flex items-center gap-1">
                    <span className="truncate">{intern.nama}</span>
                    {isMe && (
                      <span className="rounded-full text-[9px] font-medium text-brand-primary bg-brand-primary/12 px-1.5 py-0.5 shrink-0">
                        Kamu
                      </span>
                    )}
                  </p>
                  <p className="text-[10px] text-ink-muted truncate">
                    {intern.departemen_nama || "Magang"}
                  </p>
                </div>
              </div>

              {onTagIntern && !isMe && (
                <button
                  type="button"
                  onClick={() => onTagIntern(intern)}
                  className="opacity-80 sm:opacity-0 sm:group-hover:opacity-100 w-7 h-7 rounded-full flex items-center justify-center hover:bg-brand-primary/12 text-brand-primary transition-all shrink-0"
                  title={`Tag @${intern.nama}`}
                  aria-label={`Tag ${intern.nama}`}
                >
                  <AtSign size={13} />
                </button>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-5 text-center">
            <p className="text-xs text-ink-muted">Tidak ada rekan yang cocok.</p>
          </div>
        )}
      </div>

      <div className="px-3 py-2.5 border-t border-ink/10 shrink-0">
        <p className="flex items-center justify-center gap-1.5 text-[10px] text-ink-muted">
          <Lock size={11} className="shrink-0" />
          <span>Khusus peserta intern</span>
        </p>
      </div>
    </aside>
  );
}