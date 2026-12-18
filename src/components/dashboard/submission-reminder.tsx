"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function SubmissionReminder({
  hasSubmitted,
  role,
}: {
  hasSubmitted: boolean;
  role: string;
}) {
  const router = useRouter();

  useEffect(() => {
    if (role !== "user" || hasSubmitted) return;

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
    }).format(new Date());
    const lastShown = localStorage.getItem("reminder-shown-date");
    if (lastShown === today) return;

    const timer = setTimeout(() => {
      toast.warning("Kamu belum isi logbook hari ini", {
        description: "Jangan lupa catat aktivitas kamu sebelum pulang",
        action: {
          label: "Isi Sekarang",
          onClick: () => router.push("/report/new"),
        },
        duration: 10000,
        id: "submission-reminder",
      });
      localStorage.setItem("reminder-shown-date", today);
    }, 2000);

    return () => clearTimeout(timer);
  }, [hasSubmitted, role, router]);

  return null;
}