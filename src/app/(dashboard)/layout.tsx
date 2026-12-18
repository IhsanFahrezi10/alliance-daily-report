import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { TopNavBar, MobileBottomDock } from "@/components/layout/app-shell";
import { ThemeProvider } from "@/components/theme-provider";
import SubmissionReminder from "@/components/dashboard/submission-reminder";
import ChatFloatingButton from "@/components/chat/chat-floating-button";
import DashboardPet from "@/components/dashboard/dashboard-pet";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(now);
  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);

  const [{ data: profile }, { data: todayReport }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*, departemen:departemen_id (nama)")
      .eq("id", user.id)
      .single(),
    supabase
      .from("reports")
      .select("id")
      .eq("user_id", user.id)
      .eq("tanggal", today)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  const hasSubmittedToday = !!todayReport;
  const role = (profile as { role?: string } | null)?.role || "user";
  const themeAccent = (profile as { theme_accent?: string } | null)?.theme_accent || "blue";
  const themeMode = (profile as { theme_mode?: string } | null)?.theme_mode || "light";
  const userName = (profile as { nama?: string | null } | null)?.nama || undefined;

  return (
    <ThemeProvider initialTheme={themeAccent} initialMode={themeMode}>
      <SubmissionReminder hasSubmitted={hasSubmittedToday} role={role} />

      <TopNavBar
        profile={profile}
        hasSubmittedToday={hasSubmittedToday}
        dateLabel={formattedDate}
        userId={user.id}
      />

      <main className="flex-1 w-full pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-8">{children}</div>
      </main>

      <MobileBottomDock profile={profile} hasSubmittedToday={hasSubmittedToday} />

      <ChatFloatingButton role={role} />
          <DashboardPet role={role} hasSubmittedToday={hasSubmittedToday} userName={userName} />
    </ThemeProvider>
  );
}