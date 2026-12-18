"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Moon, Sun } from "lucide-react";

export default function ThemeModeToggle({ current }: { current: string }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mode, setMode] = useState(current);
  const [loading, setLoading] = useState<string | null>(null);

  const isDark = mode === "dark";

  const handleSetMode = async (newMode: "light" | "dark") => {
    if (loading || newMode === (isDark ? "dark" : "light")) return;
    setLoading(newMode);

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
      .update({ theme_mode: newMode })
      .eq("id", user.id);

    setLoading(null);

    if (error) {
      toast.error("Gagal ubah mode: " + error.message);
      return;
    }

    setMode(newMode);
    toast.success(newMode === "dark" ? "Mode gelap diaktifkan" : "Mode terang diaktifkan");
    router.refresh();
  };

  return (
    <div
      role="group"
      aria-label="Mode tampilan"
      className="inline-flex items-center rounded-lg border border-ink/10 bg-ink/[0.04] p-0.5 shrink-0"
    >
      <button
        type="button"
        onClick={() => handleSetMode("light")}
        disabled={!!loading}
        aria-pressed={!isDark}
        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs transition-colors cursor-pointer ${
          !isDark
            ? "bg-[var(--glass-surface)] text-ink font-medium border border-ink/10"
            : "text-ink-muted hover:text-ink border border-transparent"
        }`}
      >
        {loading === "light" ? <Loader2 size={13} className="animate-spin" /> : <Sun size={13} />}
        <span>Terang</span>
      </button>

      <button
        type="button"
        onClick={() => handleSetMode("dark")}
        disabled={!!loading}
        aria-pressed={isDark}
        className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs transition-colors cursor-pointer ${
          isDark
            ? "bg-[var(--glass-surface)] text-ink font-medium border border-ink/10"
            : "text-ink-muted hover:text-ink border border-transparent"
        }`}
      >
        {loading === "dark" ? <Loader2 size={13} className="animate-spin" /> : <Moon size={13} />}
        <span>Gelap</span>
      </button>
    </div>
  );
}