"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessagesSquare } from "lucide-react";

export default function ChatFloatingButton({ role }: { role?: string }) {
  const pathname = usePathname();

  const allowed = ["user", "super_admin", "admin"].includes(role || "");
  const hiddenRoute =
    pathname === "/chat" ||
    pathname.startsWith("/chat/") ||
    pathname.endsWith("/print") ||
    pathname.startsWith("/report/bulk-print");

  if (!allowed || hiddenRoute) {
    return null;
  }

  return (
    <div
      className="hidden md:block fixed bottom-6 right-6 z-40"
      style={{ animation: "fab-in 0.25s ease-out both" }}
    >
      <Link
        href="/chat"
        className="liquid-pill group flex items-center gap-2.5 pl-2 pr-4 py-2 rounded-full transition-transform"
        title="Buka Chat Anak Intern"
        aria-label="Buka Chat Anak Intern"
      >
        <span className="relative w-9 h-9 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0">
          <MessagesSquare size={17} strokeWidth={2} />
          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-white/90 animate-pulse" />
        </span>
        <span className="flex flex-col text-left leading-tight">
          <span className="text-xs font-semibold text-ink">Chat Intern</span>
          <span className="text-[10px] text-ink-muted">Live room</span>
        </span>
      </Link>
    </div>
  );
}