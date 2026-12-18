"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

import LoginCard3D from "@/components/login/login-card-3d";
export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      toast.error("Login gagal: " + error.message);
      return;
    }
    toast.success("Login berhasil!");
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <div className="min-h-screen relative overflow-x-clip flex flex-col bg-[#eef3fb] dark:bg-[#070d18] text-ink">
      {/* Static Ambient Mesh Background (ringan GPU, aman light & dark) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 dark:hidden"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 68% 58% at 10% -5%, rgba(0, 174, 239, 0.28) 0%, transparent 62%), radial-gradient(ellipse 58% 52% at 95% 12%, rgba(59, 130, 246, 0.22) 0%, transparent 60%), radial-gradient(ellipse 72% 56% at 50% 108%, rgba(99, 102, 241, 0.16) 0%, transparent 64%), radial-gradient(ellipse 42% 40% at 24% 72%, rgba(56, 189, 248, 0.15) 0%, transparent 62%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden dark:block"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 62% 54% at 10% -2%, rgba(14, 165, 233, 0.24) 0%, transparent 62%), radial-gradient(ellipse 56% 50% at 94% 10%, rgba(59, 130, 246, 0.22) 0%, transparent 60%), radial-gradient(ellipse 68% 54% at 52% 106%, rgba(99, 102, 241, 0.18) 0%, transparent 65%)",
        }}
      />

      <style>{`
        @keyframes login-fade-up {
          from { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.985); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .login-anim { animation: none !important; opacity: 1 !important; transform: none !important; }
        }
      `}</style>

      <div className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10 flex flex-col justify-between">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4">
          <div className="liquid-pill px-4 py-2 rounded-full flex items-center">
            <span className="flex items-center dark:bg-white/92 dark:px-2.5 dark:py-1 dark:rounded-full">
              <Image
                src="/logo-maganghub.png"
                alt="Maganghub"
                width={140}
                height={38}
                className="h-5 sm:h-6 w-auto"
                priority
              />
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ink/[0.04] border border-ink/10 text-xs font-medium text-ink/70">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
            Portal Logbook Magang
          </span>
        </header>

        {/* Main Content */}
        <main className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center my-8 lg:my-10">
          {/* Left Hero */}
          <div
            className="login-anim hidden lg:flex lg:col-span-7 flex-col space-y-6"
            style={{ animation: "login-fade-up 0.55s cubic-bezier(0.16, 1, 0.3, 1) both" }}
          >
            <span className="inline-flex items-center self-start px-3 py-1 rounded-full bg-brand-primary/10 text-brand-primary text-xs font-medium">
              Program Magang Nasional · Alliance World
            </span>

            <h1 className="text-5xl xl:text-6xl font-semibold tracking-tight leading-[1.06] text-ink">
              Catat setiap kegiatan magang dengan{" "}
              <span className="text-brand-primary">rapi</span>.
            </h1>

            <p className="text-base text-ink-muted max-w-lg leading-relaxed">
              Satu workspace bersih untuk mencatat logbook harian, diskusi bersama rekan intern,
              dan ekspor otomatis ke <span className="font-medium text-ink">PDF A4</span> siap
              cetak.
            </p>

            <div className="pt-2 flex items-center gap-3">
              <div className="liquid-card px-4 py-2.5 rounded-full inline-flex items-center gap-4">
                <span className="flex items-center gap-4 dark:bg-white/92 dark:px-3 dark:py-1 dark:rounded-full">
                  <Image
                    src="/logo-kemnaker.png"
                    alt="Kemnaker"
                    width={110}
                    height={30}
                    className="h-6 w-auto"
                  />
                  <span className="w-px h-5 bg-black/15" />
                  <Image
                    src="/logo-alliance.png"
                    alt="Alliance World"
                    width={110}
                    height={30}
                    className="h-6 w-auto"
                  />
                </span>
              </div>
            </div>
          </div>

          {/* Right Floating Liquid Glass Card */}
          <div
            className="login-anim lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none"
            style={{ animation: "login-fade-up 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both" }}
          >
            <div className="isolate relative liquid-popover rounded-xl p-6 sm:p-8 space-y-6 overflow-hidden">
            <LoginCard3D />
              <div className="space-y-1.5">
                <h2 className="text-2xl font-semibold tracking-tight text-ink">Masuk ke akun</h2>
                <p className="text-sm text-ink-muted">
                  Gunakan email dan password dari admin magang.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-xs font-medium text-ink/75 pl-1">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
                    />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="w-full rounded-2xl bg-ink/[0.04] border border-ink/12 pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="password" className="text-xs font-medium text-ink/75 pl-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
                    />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Masukkan password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="w-full rounded-2xl bg-ink/[0.04] border border-ink/12 pl-10 pr-11 py-3 text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-xl text-ink/45 hover:text-ink hover:bg-ink/[0.05] transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="liquid-btn-primary w-full rounded-full py-3.5 px-5 text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
                >
                  <span>{loading ? "Memproses..." : "Masuk"}</span>
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </form>

              <p className="text-xs text-ink-muted leading-relaxed pt-4 border-t border-ink/10">
                Aktivitas tersusun otomatis dalam template tabel standar dan siap diunduh sebagai{" "}
                <span className="font-medium text-ink">PDF A4</span>.
              </p>
            </div>

            {/* Partner logos for mobile */}
            <div className="lg:hidden mt-5 flex justify-center">
              <div className="liquid-card px-4 py-2 rounded-full inline-flex items-center gap-3">
                <span className="flex items-center gap-3 dark:bg-white/92 dark:px-2.5 dark:py-0.5 dark:rounded-full">
                  <Image
                    src="/logo-kemnaker.png"
                    alt="Kemnaker"
                    width={96}
                    height={24}
                    className="h-5 w-auto"
                  />
                  <span className="w-px h-4 bg-black/15" />
                  <Image
                    src="/logo-alliance.png"
                    alt="Alliance World"
                    width={96}
                    height={24}
                    className="h-5 w-auto"
                  />
                </span>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="text-xs text-ink/50 text-center lg:text-left">
          © {new Date().getFullYear()} Maganghub × Alliance World × Kemnaker
        </footer>
      </div>
    </div>
  );
}