"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Smile, X } from "lucide-react";

const EMOJI_CATEGORIES = [
  {
    name: "Populer",
    emojis: [
      "🔥", "😂", "👍", "❤️", "🎉", "🚀", "👏", "🙏", "🥳", "😎", "🤔", "💡", "⚡", "☕", "👀",
      "💯", "🙌", "✨",
    ],
  },
  {
    name: "Ekspresi",
    emojis: [
      "😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍",
      "🤩", "😘", "😗", "😋", "😛", "😜", "🤪", "😝", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐",
      "😑", "😶", "😏", "😒", "🙄", "😬", "😌", "😔", "😪", "😴", "😷", "🤒", "🤕", "🤢", "🥵",
      "🥶", "🥴", "😵", "🤯", "🤠", "🥳", "😎", "🤓", "🧐",
    ],
  },
  {
    name: "Gestur",
    emojis: [
      "👍", "👎", "👊", "✊", "🤛", "🤜", "🤞", "✌️", "🤟", "🤘", "👌", "🤏", "👈", "👉", "👆",
      "👇", "✋", "🤚", "🖐", "👋", "🤙", "💪", "🙏", "👏", "🤝", "🙌", "👐", "🤲",
    ],
  },
  {
    name: "Simbol & Benda",
    emojis: [
      "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "❣️", "💕", "✨", "⭐️", "🌟", "🔥",
      "⚡", "💡", "📌", "📝", "📅", "⏰", "🎯", "🚀", "💻", "📱", "☕", "🍕", "🍔", "🍿", "🎉",
      "🏆", "🥇", "💯",
    ],
  },
];

const EMOJI_KEYWORDS: Record<string, string> = {
  "🔥": "api panas fire hot semangat mantap",
  "😂": "ketawa ngakak laugh lol haha",
  "🤣": "ketawa ngakak rofl laugh",
  "😀": "senyum senang happy smile",
  "😄": "senyum senang happy smile",
  "😊": "senyum manis blush smile",
  "😎": "keren cool sunglasses",
  "🥳": "pesta party ulang tahun selamat",
  "🤔": "mikir bingung think",
  "😴": "tidur ngantuk sleep",
  "😔": "sedih sad",
  "👍": "jempol oke mantap setuju like ok",
  "👎": "dislike tidak setuju",
  "👏": "tepuk tangan apresiasi clap bravo",
  "🙏": "terima kasih makasih maaf mohon thanks pray",
  "💪": "semangat kuat otot strong",
  "🤝": "salaman deal sepakat",
  "👋": "halo dadah sapa wave hi",
  "❤️": "love hati cinta suka heart",
  "✨": "kilau cantik sparkle",
  "🎉": "pesta selamat party celebrate",
  "🚀": "roket cepat gas rocket launch",
  "💡": "ide lampu pintar idea",
  "⚡": "listrik cepat petir zap",
  "☕": "kopi ngopi coffee cafe",
  "👀": "mata lihat intip eyes",
  "💯": "seratus sempurna mantap 100",
  "🙌": "hore semangat yeay",
  "💻": "laptop kerja coding dev",
  "📱": "hp ponsel phone",
  "📌": "pin penting catatan",
  "📝": "tulis catatan logbook laporan",
  "📅": "kalender tanggal jadwal",
  "⏰": "jam waktu deadline alarm",
  "🎯": "target fokus tepat",
  "🍕": "pizza makan lapar",
  "🍔": "burger makan lapar",
  "🏆": "piala juara menang",
};

const ALL_EMOJIS = Array.from(new Set(EMOJI_CATEGORIES.flatMap((c) => c.emojis)));

export const QUICK_EMOJIS = ["😀", "😂", "🔥", "👍", "🎉", "🚀", "❤️", "👏", "💡", "⚡", "👀", "✨"];

type Props = {
  onSelect: (emoji: string) => void;
  open: boolean;
  onClose: () => void;
};

export default function EmojiPicker({ onSelect, open, onClose }: Props) {
  const [activeTab, setActiveTab] = useState(0);
  const [search, setSearch] = useState("");
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, onClose]);

  const filteredEmojis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return EMOJI_CATEGORIES[activeTab].emojis;
    return ALL_EMOJIS.filter((emoji) => {
      if (emoji.includes(q)) return true;
      return (EMOJI_KEYWORDS[emoji] || "").includes(q);
    });
  }, [search, activeTab]);

  if (!open) return null;

  return (
    <div
      ref={popoverRef}
      style={{ animation: "emoji-pop-in 0.16s ease-out both" }}
      className="absolute bottom-full mb-2.5 left-2 right-2 sm:left-3 sm:right-auto sm:w-80 max-w-[calc(100vw-2rem)] z-50 bg-paper border border-ink/12 rounded-xl shadow-[var(--popover-shadow)] p-3.5"
    >
      <style>{`
        @keyframes emoji-pop-in {
          from { opacity: 0; transform: translateY(8px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-ink/10">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-brand-primary/12 text-brand-primary flex items-center justify-center">
            <Smile size={14} />
          </span>
          <span className="text-xs font-semibold text-ink">Pilih emoji</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.06] transition-colors"
          aria-label="Tutup"
        >
          <X size={14} />
        </button>
      </div>

      <div className="relative mb-2.5">
        <Search
          size={13}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari emoji (mis. api, kopi, ketawa)..."
          className="w-full pl-8 pr-8 py-2 text-xs rounded-2xl bg-ink/[0.04] border border-ink/12 text-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 placeholder:text-ink/35 transition-all"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-ink/50 hover:text-ink hover:bg-ink/[0.08]"
          >
            <X size={11} />
          </button>
        )}
      </div>

      {!search && (
        <div className="flex mb-2 gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
          {EMOJI_CATEGORIES.map((cat, idx) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setActiveTab(idx)}
              aria-pressed={activeTab === idx}
              className={`rounded-full text-[11px] font-medium px-3 py-1 transition-colors shrink-0 ${
                activeTab === idx
                  ? "bg-brand-primary text-white shadow-sm"
                  : "text-ink-muted hover:text-ink hover:bg-ink/[0.06]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {filteredEmojis.length > 0 ? (
        <div className="grid grid-cols-7 gap-1 max-h-48 overflow-y-auto p-0.5">
          {filteredEmojis.map((emoji, idx) => (
            <button
              key={`${emoji}-${idx}`}
              type="button"
              onClick={() => {
                onSelect(emoji);
                onClose();
              }}
              className="w-9 h-9 flex items-center justify-center text-lg hover:bg-brand-primary/12 active:scale-125 hover:scale-125 transition-transform rounded-xl"
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-xs text-ink-muted">
          Tidak ada emoji yang cocok dengan &quot;{search}&quot;.
        </p>
      )}
    </div>
  );
}