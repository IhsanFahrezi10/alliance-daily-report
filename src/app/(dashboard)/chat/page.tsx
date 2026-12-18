import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import ChatRoom, { ChatMessage } from "@/components/chat/chat-room";
import { InternProfile } from "@/components/chat/mention-popup";

function getAdminClient() {
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return null;
}

export const metadata = {
  title: "Alliance Daily Report - Maganghub",
  description: "Ruang obrolan khusus anak intern Maganghub",
};

export default async function ChatPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, nama, role, avatar_url")
    .eq("id", user.id)
    .single();

  const allowedRoles = ["user", "super_admin", "admin"];
  if (!allowedRoles.includes(profile?.role)) {
    redirect("/dashboard");
  }

  const { data: internsRaw } = await supabase
    .from("profiles")
    .select("id, nama, role, avatar_url, departemen:departemen_id(nama)")
    .in("role", ["user", "super_admin", "admin"])
    .order("nama", { ascending: true });

  const interns: InternProfile[] = (internsRaw || []).map((u: any) => ({
    id: u.id,
    nama: u.nama,
    avatar_url: u.avatar_url,
    departemen_nama: Array.isArray(u.departemen)
      ? u.departemen[0]?.nama
      : u.departemen?.nama || "Magang",
  }));

  let initialMessages: ChatMessage[] = [];
  let needsSetup = false;

  const db = getAdminClient() || supabase;

  const { data: messagesData, error: messagesError } = await db
    .from("intern_messages")
    .select(
      `
      id,
      content,
      mentions,
      reactions,
      created_at,
      user_id,
      author:user_id (
        id,
        nama,
        avatar_url,
        departemen:departemen_id (nama)
      )
    `
    )
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(100);

  if (messagesError) {
    if (messagesError.code === "PGRST205" || messagesError.message?.includes("does not exist")) {
      needsSetup = true;
    }
  } else if (messagesData) {
    initialMessages = messagesData as unknown as ChatMessage[];
  }

  return (
    <div className="space-y-2.5">
      {/* Slim 1-Row Page Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-tight">
            Ruang Obrolan Intern
          </h1>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary text-[11px] font-medium tabular-nums shrink-0">
            {interns.length} rekan magang
          </span>
        </div>
      </div>

      {/* Main Chat Container */}
      <ChatRoom
        initialMessages={initialMessages}
        interns={interns}
        currentUserId={user.id}
        currentUserName={profile?.nama || "Anak Intern"}
        initialNeedsSetup={needsSetup}
      />
    </div>
  );
}