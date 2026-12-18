"use client";

import { useMemo } from "react";
import { AtSign, Users } from "lucide-react";

export type InternProfile = {
  id: string;
  nama: string;
  avatar_url?: string | null;
  departemen_nama?: string;
};

type Props = {
  interns: InternProfile[];
  filter: string;
  selectedIndex: number;
  onSelect: (intern: InternProfile) => void;
  open: boolean;
};

export default function MentionPopup({
  interns,
  filter,
  selectedIndex,
  onSelect,
  open,
}: Props) {
  const filtered = useMemo(() => {
    const cleanFilter = filter.toLowerCase().trim();
    return interns.filter((intern) => intern.nama.toLowerCase().includes(cleanFilter));
  }, [interns, filter]);

  if (!open) return null;

  return (
    <div
      style={{ animation: "mention-pop-in 0.14s ease-out both" }}
      className="absolute bottom-full mb-2.5 left-2 right-2 sm:left-3 sm:right-auto sm:w-80 max-w-[calc(100vw-2rem)] bg-paper border border-ink/12 rounded-xl shadow-[var(--popover-shadow)] z-50 overflow-hidden"
    >
      <style>{`
        @keyframes mention-pop-in {
          from { opacity: 0; transform: translateY(8px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <div className="flex items-center justify-between px-3.5 py-2.5 bg-ink/[0.03] border-b border-ink/10">
        <div className="flex items-center gap-2 text-brand-primary">
          <AtSign size={14} />
          <span className="text-xs font-semibold text-ink">Tag rekan intern</span>
        </div>
        <span className="text-[11px] text-ink-muted tabular-nums">{filtered.length} ditemukan</span>
      </div>

      <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5">
        {filtered.length > 0 ? (
          filtered.map((intern, idx) => {
            const isSelected = idx === selectedIndex;
            const initial = intern.nama.charAt(0).toUpperCase();

            return (
              <button
                key={intern.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(intern);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  onSelect(intern);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-2xl flex items-center gap-2.5 transition-colors ${
                  isSelected
                    ? "bg-brand-primary text-white shadow-sm"
                    : "hover:bg-ink/[0.05] active:bg-ink/[0.08] text-ink"
                }`}
              >
                {intern.avatar_url ? (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 ring-1 ring-ink/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={intern.avatar_url}
                      alt={intern.nama}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                      isSelected ? "bg-white/20 text-white" : "bg-brand-primary/12 text-brand-primary"
                    }`}
                  >
                    {initial}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-semibold truncate leading-tight ${
                      isSelected ? "text-white" : "text-ink"
                    }`}
                  >
                    {intern.nama}
                  </p>
                  {intern.departemen_nama && (
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isSelected ? "text-white/80" : "text-ink-muted"
                      }`}
                    >
                      {intern.departemen_nama}
                    </p>
                  )}
                </div>

                <span
                  className={`rounded-full text-[10px] font-medium px-2 py-0.5 shrink-0 ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-brand-primary/10 text-brand-primary"
                  }`}
                >
                  @tag
                </span>
              </button>
            );
          })
        ) : (
          <div className="p-5 text-center space-y-1.5">
            <Users size={18} className="mx-auto text-ink/30" />
            <p className="text-xs text-ink-muted">
              Tidak ada intern dengan nama &quot;{filter}&quot;
            </p>
          </div>
        )}
      </div>

      <div className="px-3.5 py-2 bg-ink/[0.02] border-t border-ink/10 flex items-center justify-between text-[10px] text-ink-muted">
        <span className="hidden sm:inline">Gunakan ↑ ↓ lalu Enter</span>
        <span className="sm:hidden">Ketuk nama untuk tag</span>
        <span>Esc untuk batal</span>
      </div>
    </div>
  );
}