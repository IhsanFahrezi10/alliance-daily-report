"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ChevronDown, Loader2 } from "lucide-react";

type Props = {
  userId: string;
  currentRole: string;
  disabled?: boolean;
};

export default function UserRoleSelect({ userId, currentRole, disabled }: Props) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [role, setRole] = useState(currentRole);
  const [loading, setLoading] = useState(false);

  const handleChange = async (newRole: string) => {
    setLoading(true);
    const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId);
    setLoading(false);

    if (error) {
      toast.error("Gagal ubah role: " + error.message);
      return;
    }

    setRole(newRole);
    toast.success("Role berhasil diubah");
    router.refresh();
  };

  if (disabled) {
    return (
      <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-ink/[0.06] text-ink/70 text-xs font-medium capitalize">
        {role.replace(/_/g, " ")} · kamu
      </span>
    );
  }

  return (
    <div className="relative">
      <select
        value={role}
        onChange={(e) => handleChange(e.target.value)}
        disabled={loading}
        aria-label="Pilih role user"
        className="w-full appearance-none rounded-full bg-ink/[0.04] border border-ink/12 pl-3.5 pr-8 py-1.5 text-xs font-medium text-ink focus:outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 transition-all cursor-pointer disabled:opacity-60"
      >
        <option value="user" className="bg-paper text-ink">
          User
        </option>
        <option value="admin" className="bg-paper text-ink">
          Admin
        </option>
        <option value="super_admin" className="bg-paper text-ink">
          Super Admin
        </option>
      </select>
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink/50">
        {loading ? <Loader2 size={13} className="animate-spin" /> : <ChevronDown size={13} />}
      </span>
    </div>
  );
}