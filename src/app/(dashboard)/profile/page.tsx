import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Building2, Calendar, Mail, ShieldCheck } from "lucide-react";
import ProfileForm from "./profile-form";
import AvatarUpload from "@/components/profile/avatar-upload";
import ThemePicker from "./theme-picker";
import ThemeModeToggle from "./theme-mode-toggle";

const joinedDateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function formatJoined(dateStr: string | null | undefined): string {
  if (!dateStr) return "-";
  const dt = new Date(dateStr);
  return Number.isNaN(dt.getTime()) ? "-" : joinedDateFmt.format(dt);
}

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: departemenListRaw }] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, nama, role, mentor_nama, avatar_url, departemen_id, theme_accent, theme_mode, created_at"
      )
      .eq("id", user.id)
      .single(),
    supabase.from("departemen").select("id, nama").order("nama"),
  ]);

  const departemen = profile?.departemen_id
    ? (departemenListRaw || []).find((d) => d.id === profile.departemen_id) || null
    : null;

  const departemenList =
    profile?.role === "hr_approver"
      ? departemenListRaw || []
      : (departemenListRaw || []).filter((d) => d.nama !== "HR Alliance");

  const departemenName =
    profile?.role === "hr_approver" ? "HR Alliance" : departemen?.nama || "Belum diatur";
  const departemenId = departemen?.id || "";

  return (
    <div className="space-y-4">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Profil Saya
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium capitalize">
              {profile?.role?.replace(/_/g, " ") || "user"}
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Kelola identitas akun, departemen, dan tampilan workspace.
          </p>
        </div>
        <div className="self-start sm:self-auto shrink-0">
          <ThemeModeToggle current={profile?.theme_mode || "light"} />
        </div>
      </div>

      {/* BENTO ROW: IDENTITY (5) + FORM (7) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-5 liquid-card p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex flex-col items-center justify-center text-center pt-1">
            <AvatarUpload
              userId={user.id}
              currentAvatarUrl={profile?.avatar_url || null}
              userName={profile?.nama || "User"}
            />
            <p className="text-base font-semibold text-ink mt-2.5 leading-tight truncate max-w-full">
              {profile?.nama || "User"}
            </p>
            <span className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              Akun aktif
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-ink/[0.04] px-3 py-2.5 space-y-1 min-w-0 sm:col-span-2">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Mail size={12} className="text-brand-primary shrink-0" />
                <span>Email</span>
              </p>
              <p className="text-xs sm:text-sm font-medium text-ink break-all">{user.email}</p>
            </div>

            <div className="rounded-xl bg-ink/[0.04] px-3 py-2.5 space-y-1 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Building2 size={12} className="text-brand-primary shrink-0" />
                <span>Departemen</span>
              </p>
              <p className="text-xs sm:text-sm font-medium text-ink truncate">{departemenName}</p>
            </div>

            <div className="rounded-xl bg-ink/[0.04] px-3 py-2.5 space-y-1 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <Calendar size={12} className="text-brand-primary shrink-0" />
                <span>Terdaftar</span>
              </p>
              <p className="text-xs sm:text-sm font-medium text-ink tabular-nums">
                {formatJoined(profile?.created_at)}
              </p>
            </div>

            <div className="rounded-xl bg-ink/[0.04] px-3 py-2.5 flex items-center justify-between gap-2 sm:col-span-2 min-w-0">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                <ShieldCheck size={12} className="text-green-700 shrink-0" />
                <span>Peran sistem</span>
              </p>
              <span className="text-xs font-semibold text-ink capitalize">
                {profile?.role?.replace(/_/g, " ") || "user"}
              </span>
            </div>
          </div>
        </section>

        <div className="lg:col-span-7 min-w-0">
          <ProfileForm
            profile={{
              nama: profile?.nama || "",
              departemen_id: departemenId,
              mentor_nama: profile?.mentor_nama || "",
              role: profile?.role || "user",
            }}
            departemenList={departemenList}
          />
        </div>
      </div>

      {/* THEME PICKER (FULL WIDTH) */}
      <ThemePicker current={profile?.theme_accent || "blue"} />
    </div>
  );
}