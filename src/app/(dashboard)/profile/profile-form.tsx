"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Building2, Loader2, Save, User, Users } from "lucide-react";

type Props = {
  profile: {
    nama: string;
    departemen_id: string;
    mentor_nama: string;
    role: string;
  };
  departemenList: Array<{ id: string; nama: string }>;
};

const fieldClass =
  "w-full h-[38px] rounded-xl bg-ink/[0.04] border border-ink/12 pl-9 pr-3 text-xs sm:text-sm text-ink placeholder:text-ink/35 focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all";

export default function ProfileForm({ profile, departemenList }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [nama, setNama] = useState(profile.nama);
  const [departemenId, setDepartemenId] = useState(profile.departemen_id);
  const [mentorNama, setMentorNama] = useState(profile.mentor_nama);
  const [loading, setLoading] = useState(false);

  const isHrApprover = profile.role === "hr_approver";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim()) {
      toast.error("Nama wajib diisi");
      return;
    }

    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Sesi habis, silakan login ulang");
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        nama: nama.trim(),
        departemen_id: departemenId || null,
        mentor_nama: isHrApprover ? null : mentorNama.trim() || null,
      })
      .eq("id", user.id);

    setLoading(false);

    if (error) {
      toast.error("Gagal update profil: " + error.message);
      return;
    }

    toast.success("Profil berhasil diupdate!");
    router.refresh();
  };

  return (
    <section className="liquid-card p-4 sm:p-5 h-full flex flex-col gap-4">
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-ink/[0.08]">
        <span className="w-7 h-7 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
          <User size={14} />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-ink leading-tight">Edit profil</h2>
          <p className="text-[11px] text-ink-muted">
            Perbarui identitas yang tampil di workspace dan header PDF.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1">
            <label htmlFor="profile-nama" className="text-[11px] font-medium text-ink-muted pl-1">
              Nama lengkap
            </label>
            <div className="relative">
              <User
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
              />
              <input
                id="profile-nama"
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Nama lengkap kamu"
                className={fieldClass}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="profile-dept" className="text-[11px] font-medium text-ink-muted pl-1">
              Departemen
            </label>
            <div className="relative">
              <Building2
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
              />
              <select
                id="profile-dept"
                value={departemenId}
                onChange={(e) => setDepartemenId(e.target.value)}
                className={`${fieldClass} cursor-pointer`}
              >
                <option value="" className="bg-paper text-ink">
                  — Pilih departemen —
                </option>
                {departemenList.map((d) => (
                  <option key={d.id} value={d.id} className="bg-paper text-ink">
                    {d.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mentor field — hanya untuk non-HR Approver */}
        {!isHrApprover && (
          <div className="space-y-1">
            <label htmlFor="profile-mentor" className="text-[11px] font-medium text-ink-muted pl-1">
              Nama mentor
            </label>
            <div className="relative">
              <Users
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 pointer-events-none"
              />
              <input
                id="profile-mentor"
                type="text"
                value={mentorNama}
                onChange={(e) => setMentorNama(e.target.value)}
                placeholder="Nama mentor yang membimbing kamu"
                className={fieldClass}
              />
            </div>
            <p className="text-[11px] text-ink-muted pl-1">
              Nama ini akan muncul di bagian header laporan PDF.
            </p>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-ink/[0.08] flex items-center justify-end">
          <button
            type="submit"
            disabled={loading}
            className="liquid-btn-primary h-[38px] inline-flex items-center justify-center gap-2 rounded-full px-5 text-xs sm:text-sm font-medium disabled:opacity-60 w-full sm:w-auto"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{loading ? "Menyimpan..." : "Simpan perubahan"}</span>
          </button>
        </div>
      </form>
    </section>
  );
}