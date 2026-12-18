"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2, Palette } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

const THEMES = [
  {
    value: "classic",
    label: "Classic",
    color: "#1b4f8a",
    accent: "#0284c7",
    desc: "Netral & formal",
  },
  {
    value: "forest",
    label: "Forest",
    color: "#1f6a4a",
    accent: "#059669",
    desc: "Hijau tenang",
  },
  {
    value: "midnight",
    label: "Midnight",
    color: "#6d28d9",
    accent: "#a78bfa",
    desc: "Gelap ungu",
  },
  {
    value: "sunset",
    label: "Sunset",
    color: "#c2410c",
    accent: "#ea580c",
    desc: "Hangat & tegas",
  },
  {
    value: "sakura",
    label: "Sakura",
    color: "#be185d",
    accent: "#db2777",
    desc: "Lembut & cerah",
  },
];

const LEGACY_MAP: Record<string, string> = {
  blue: "classic",
  green: "forest",
  purple: "midnight",
  orange: "sunset",
  red: "sunset",
  pink: "sakura",
};

export default function ThemePicker({ current }: { current: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { previewTheme, setPreviewTheme } = useTheme();
  const [loading, setLoading] = useState<string | null>(null);

  const normalizedCurrent = LEGACY_MAP[current] ?? current;

  const handleSelect = async (value: string) => {
    if (value === normalizedCurrent) return;
    setLoading(value);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(null);
      toast.error("Sesi habis, login ulang");
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ theme_accent: value })
      .eq("id", user.id);

    setLoading(null);

    if (error) {
      toast.error("Gagal ubah tema: " + error.message);
      return;
    }

    toast.success(`Tema ${value} aktif!`);
    router.refresh();
  };

  const activeTheme = previewTheme
    ? THEMES.find((t) => t.value === previewTheme)
    : THEMES.find((t) => t.value === normalizedCurrent);

  return (
    <section className="liquid-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ink/[0.08]">
        <div className="flex items-center gap-2">
          <Palette size={15} className="text-ink-muted shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-ink leading-tight">Tema aksen</h2>
            <p className="text-[11px] text-ink-muted">Hover untuk preview, klik untuk menyimpan.</p>
          </div>
        </div>

        {activeTheme && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-ink/[0.04] border border-ink/10 text-[11px]">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeTheme.color }}
            />
            <span className="text-ink-muted">{previewTheme ? "Preview:" : "Aktif:"}</span>
            <span className="font-medium text-ink">{activeTheme.label}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {THEMES.map((t) => {
          const isSaved = normalizedCurrent === t.value;
          const isPreviewing = previewTheme === t.value;
          const processing = loading === t.value;

          return (
            <button
              key={t.value}
              type="button"
              onClick={() => handleSelect(t.value)}
              onMouseEnter={() => {
                if (!loading) setPreviewTheme(t.value);
              }}
              onMouseLeave={() => setPreviewTheme(null)}
              disabled={!!loading}
              className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                isSaved
                  ? "border-brand-primary bg-brand-primary/[0.04]"
                  : isPreviewing
                    ? "border-ink/25 bg-ink/[0.02]"
                    : "border-ink/10 bg-transparent hover:bg-ink/[0.03]"
              } ${processing ? "opacity-60" : ""}`}
              title={`${t.label}${isSaved ? " (aktif)" : ""}`}
              aria-label={t.label}
              aria-pressed={isSaved}
            >
              <div className="h-6 rounded-md overflow-hidden flex mb-2.5 border border-black/[0.06]">
                <span className="w-3/4 h-full" style={{ backgroundColor: t.color }} />
                <span className="w-1/4 h-full" style={{ backgroundColor: t.accent }} />
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-ink truncate">{t.label}</span>
                {processing ? (
                  <Loader2 size={13} className="animate-spin text-ink-muted shrink-0" />
                ) : isSaved ? (
                  <Check size={13} strokeWidth={2.5} className="text-brand-primary shrink-0" />
                ) : null}
              </div>
              <p className="text-[11px] text-ink-muted truncate mt-0.5">{t.desc}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}