"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  MessageSquare,
  Settings,
  LogOut,
  Palette,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ThemePicker } from "@/components/ThemePicker";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subjects", label: "Subjects", icon: FolderKanban },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/chat", label: "AI Chat", icon: MessageSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
}

export function AppShell({ children, userName, userEmail }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setPaletteOpen(false);
      }
    }
    if (paletteOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
      return () => document.removeEventListener("mousedown", handleOutsideClick);
    }
  }, [paletteOpen]);

  const initials = (userName || userEmail || "S")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function handleLogout() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Could not log out. Please try again.");
      return;
    }
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="glass-side hidden w-60 shrink-0 flex-col border-r md:flex">
        <div className="flex h-20 items-center px-5">
          <Link
            href="/dashboard"
            className="font-display flex items-center gap-2.5 text-xl font-bold text-[var(--text)]"
          >
            <span className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl">
              <BookOpen className="h-5 w-5" />
            </span>
            <span>StudyMate AI</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Main navigation">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${
                  active
                    ? "bg-[var(--accent-soft)] font-semibold text-[var(--primary)]"
                    : "font-medium text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-[14.5px] font-medium text-[var(--muted)] transition hover:bg-rose-500/10 hover:text-[var(--danger)]"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 backdrop-blur-sm sm:px-8">
          <Link
            href="/dashboard"
            className="font-display flex items-center gap-2 text-base font-bold text-[var(--text)] md:hidden"
          >
            <span className="brand-mark flex h-8 w-8 items-center justify-center rounded-lg">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>StudyMate AI</span>
          </Link>
          <div className="hidden md:block" />

          <div className="flex items-center gap-2.5 sm:gap-3.5">
            {/* Compact accent picker popover */}
            <div className="relative" ref={popoverRef}>
              <button
                type="button"
                onClick={() => setPaletteOpen((open) => !open)}
                aria-expanded={paletteOpen}
                aria-label="Choose accent colour"
                title="Accent colour"
                className="btn-secondary flex h-10 w-10 items-center justify-center rounded-full"
              >
                <Palette className="h-4 w-4 text-[var(--primary)]" />
              </button>

              {paletteOpen && (
                <div className="glass-card absolute right-0 top-12 z-40 p-3">
                  <ThemePicker compact />
                </div>
              )}
            </div>

            <ThemeToggle />

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="text-[13px] font-semibold text-[var(--text)]">
                  {userName || "Student"}
                </p>
                <p className="text-xs text-[var(--muted)]">{userEmail}</p>
              </div>
              <div
                className="brand-mark flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold"
                title={userName || userEmail}
              >
                {initials}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-8 md:pb-10">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="glass-side fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t px-1 py-1.5 md:hidden"
      >
        {NAV_ITEMS.slice(0, 5).map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                active
                  ? "text-[var(--primary)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
