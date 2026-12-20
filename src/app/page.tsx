import Link from "next/link";
import { BookOpen, CheckSquare, Sparkles, FileText, ArrowRight } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <header className="glass-side sticky top-0 z-20 border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="font-display flex items-center gap-2.5 text-lg font-bold text-[var(--text)]"
          >
            <span className="brand-mark flex h-9 w-9 items-center justify-center rounded-xl">
              <BookOpen className="h-5 w-5" />
            </span>
            <span>StudyMate AI</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="btn-secondary hidden min-h-[40px] items-center rounded-xl px-4 text-sm font-semibold sm:inline-flex"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="btn-primary inline-flex min-h-[40px] items-center rounded-xl px-4 text-sm font-semibold"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold"
            style={{
              background: "var(--accent-soft)",
              borderColor: "var(--line)",
              color: "var(--accent)",
            }}
          >
            <Sparkles className="h-4 w-4" />
            Built for students
          </span>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-[var(--text)] sm:text-5xl">
            Study smarter with your own AI tutor
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
            Keep your subjects, tasks, deadlines, and notes in one calm workspace — and ask an AI
            tutor that actually knows what you are studying.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-base font-semibold sm:w-auto"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="btn-secondary inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-6 py-3 text-base font-semibold sm:w-auto"
            >
              Log in
            </Link>
          </div>
        </div>

        {/* 3 Feature cards */}
        <section className="mt-20 grid gap-6 sm:grid-cols-3">
          <div className="glass-card-hover p-6">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-[13px]"
              style={{
                background: "color-mix(in srgb, var(--t1) 16%, transparent)",
                color: "var(--t1)",
              }}
            >
              <CheckSquare className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[var(--text)]">
              Subjects & Tasks
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">
              Organise every course by colour, track upcoming deadlines, and mark tasks done as you
              go.
            </p>
          </div>

          <div className="glass-card-hover p-6">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-[13px]"
              style={{
                background: "color-mix(in srgb, var(--t4) 16%, transparent)",
                color: "var(--t4)",
              }}
            >
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[var(--text)]">
              Simple Study Notes
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">
              Write, search, and filter notes by subject so everything you need is easy to find
              before an exam.
            </p>
          </div>

          <div className="glass-card-hover p-6">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-[13px]"
              style={{
                background: "color-mix(in srgb, var(--t3) 16%, transparent)",
                color: "var(--t3)",
              }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[var(--text)]">
              Context-Aware AI Tutor
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[var(--muted)]">
              Chat with an AI tutor that reads your subjects, upcoming tasks, and selected notes to
              give personalised help.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
