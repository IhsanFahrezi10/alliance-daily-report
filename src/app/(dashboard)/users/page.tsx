import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ShieldAlert, Users } from "lucide-react";
import UserRoleSelect from "./user-role-select";

const shortDateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  timeZone: "Asia/Jakarta",
});

function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const dt = new Date(dateStr);
  if (Number.isNaN(dt.getTime())) return "—";
  const parts = shortDateFmt.formatToParts(dt);
  const d = parts.find((p) => p.type === "day")?.value ?? "";
  const m = parts.find((p) => p.type === "month")?.value ?? "";
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  return `${d}.${m}.${y}`;
}

export default async function UsersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: myProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (myProfile?.role !== "super_admin") {
    redirect("/dashboard");
  }

  const [{ data: usersRaw }, { data: departemenList }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, nama, role, departemen_id, avatar_url, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("departemen").select("id, nama"),
  ]);

  const departemenMap = new Map<string, string>();
  departemenList?.forEach((d) => departemenMap.set(d.id, d.nama));

  const users = (usersRaw || []).map((u) => ({
    ...u,
    departemen_nama:
      u.role === "hr_approver"
        ? "HR Alliance"
        : u.departemen_id
          ? departemenMap.get(u.departemen_id) || "—"
          : "—",
  }));

  return (
    <div className="space-y-3.5">
      {/* COMPACT HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink leading-tight">
              Kelola User
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums">
              {users.length} user
            </span>
          </div>
          <p className="text-xs text-ink-muted mt-0.5">
            Atur role dan hak akses setiap akun di sistem.
          </p>
        </div>

        <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs text-ink-muted shrink-0">
          <ShieldAlert size={13} className="text-brand-primary shrink-0" />
          <span>Role akun sendiri dikunci otomatis.</span>
        </p>
      </div>

      {/* SINGLE RESPONSIVE LIST (1x UserRoleSelect per user) */}
      {users.length ? (
        <div className="liquid-card p-1.5 sm:p-2">
          <div className="hidden md:grid grid-cols-12 gap-x-4 px-3.5 py-2 text-[11px] font-medium text-ink-muted border-b border-ink/[0.08]">
            <div className="col-span-4">User</div>
            <div className="col-span-3">Departemen</div>
            <div className="col-span-3">Role</div>
            <div className="col-span-2 text-right">Terdaftar</div>
          </div>

          <div className="divide-y divide-ink/[0.06]">
            {users.map((u) => (
              <div
                key={u.id}
                className="px-3 py-2.5 sm:px-3.5 sm:py-2.5 hover:bg-ink/[0.03] transition-colors grid grid-cols-12 gap-x-4 gap-y-2.5 md:gap-y-0 items-center"
              >
                <div className="col-span-12 md:col-span-4 flex items-center gap-3 min-w-0">
                  {u.avatar_url ? (
                    <div className="w-9 h-9 rounded-full shrink-0 overflow-hidden bg-ink/[0.06] ring-1 ring-ink/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={u.avatar_url}
                        alt={u.nama || "Avatar"}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-brand-primary/12 text-brand-primary flex items-center justify-center text-xs font-semibold shrink-0">
                      {u.nama?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] sm:text-sm font-semibold text-ink truncate">{u.nama}</p>
                    <p className="md:hidden text-[11px] text-ink-muted mt-0.5 truncate tabular-nums">
                      {u.departemen_nama} · {formatShortDate(u.created_at)}
                    </p>
                  </div>
                </div>

                <div className="hidden md:block md:col-span-3 min-w-0">
                  <p className="text-xs sm:text-[13px] text-ink-muted truncate">{u.departemen_nama}</p>
                </div>

                <div className="col-span-12 md:col-span-3 pt-2 md:pt-0 border-t md:border-t-0 border-ink/[0.08] flex items-center justify-between md:block gap-3">
                  <span className="md:hidden text-xs font-medium text-ink-muted shrink-0">Role</span>
                  <div className="flex-1 max-w-[220px] md:max-w-[240px]">
                    <UserRoleSelect userId={u.id} currentRole={u.role} disabled={u.id === user.id} />
                  </div>
                </div>

                <div className="hidden md:block md:col-span-2 text-right">
                  <p className="text-xs text-ink-muted tabular-nums">
                    {formatShortDate(u.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="liquid-card p-10 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-ink/[0.05] text-ink/35 flex items-center justify-center mx-auto">
            <Users size={20} />
          </div>
          <p className="text-sm sm:text-base font-semibold text-ink">Belum ada user terdaftar</p>
        </div>
      )}
    </div>
  );
}