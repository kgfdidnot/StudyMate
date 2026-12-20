import Link from "next/link";
import {
  FolderKanban,
  CheckSquare,
  CalendarClock,
  FileText,
  Plus,
  Sparkles,
  CheckCircle2,
  Circle,
  ArrowRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function priorityColorVar(priority: string): string {
  if (priority === "high") return "var(--hi)";
  if (priority === "medium") return "var(--md)";
  return "var(--lo)";
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const weekLater = new Date(today);
  weekLater.setDate(today.getDate() + 7);
  const weekLaterStr = weekLater.toISOString().slice(0, 10);

  const [profileRes, subjectsRes, tasksRes, notesRes, sessionsRes] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user!.id)
        .single(),
      supabase
        .from("subjects")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id),
      supabase
        .from("tasks")
        .select("id, title, due_date, priority, status, subjects(name, color)")
        .eq("user_id", user!.id)
        .order("due_date", { ascending: true, nullsFirst: false }),
      supabase
        .from("notes")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id),
      supabase
        .from("chat_sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id),
    ]);

  const fullName =
    profileRes.data?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    "Student";
  const firstName = fullName.split(" ")[0] || "Student";

  const subjectCount = subjectsRes.count ?? 0;
  const noteCount = notesRes.count ?? 0;
  const chatCount = sessionsRes.count ?? 0;
  const tasks = tasksRes.data ?? [];
  const tasksTodo = tasks.filter((t) => t.status !== "done").length;
  const dueThisWeek = tasks.filter(
    (t) =>
      t.status !== "done" &&
      t.due_date &&
      t.due_date >= todayStr &&
      t.due_date <= weekLaterStr
  ).length;

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== "done" && t.due_date)
    .slice(0, 5);

  const checklist = [
    {
      label: "Add your first subject",
      href: "/subjects",
      done: subjectCount > 0,
    },
    {
      label: "Add a task with a deadline",
      href: "/tasks",
      done: tasks.length > 0,
    },
    {
      label: "Write a study note",
      href: "/notes",
      done: noteCount > 0,
    },
    {
      label: "Ask the AI tutor a question",
      href: "/chat",
      done: chatCount > 0,
    },
  ];
  const doneCount = checklist.filter((item) => item.done).length;
  const progressPct = Math.round((doneCount / checklist.length) * 100);
  const showChecklist = doneCount < checklist.length;

  const statCards = [
    {
      label: "Subjects",
      value: subjectCount,
      icon: FolderKanban,
      colorVar: "var(--t1)",
      href: "/subjects",
    },
    {
      label: "Tasks to do",
      value: tasksTodo,
      icon: CheckSquare,
      colorVar: "var(--t2)",
      href: "/tasks",
    },
    {
      label: "Due this week",
      value: dueThisWeek,
      icon: CalendarClock,
      colorVar: "var(--t3)",
      href: "/tasks",
    },
    {
      label: "Notes",
      value: noteCount,
      icon: FileText,
      colorVar: "var(--t4)",
      href: "/notes",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-1.5 text-[15px] text-[var(--muted)]">
            Here&apos;s a quick overview of your study progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/tasks"
            className="btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add task
          </Link>
          <Link
            href="/notes"
            className="btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <FileText className="h-4 w-4" />
            Add note
          </Link>
          <Link
            href="/chat"
            className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <Sparkles className="h-4 w-4" />
            Ask AI
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, colorVar, href }) => (
          <Link key={label} href={href} className="glass-card-hover p-5">
            <div
              className="flex h-[42px] w-[42px] items-center justify-center rounded-[13px]"
              style={{
                background: `color-mix(in srgb, ${colorVar} 16%, transparent)`,
                color: colorVar,
              }}
            >
              <Icon className="h-5 w-5" />
            </div>
            <p className="font-display mt-4 text-[34px] font-bold leading-none tracking-tight text-[var(--text)]">
              {value}
            </p>
            <p className="mt-1.5 text-sm text-[var(--muted)]">{label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
        {/* Upcoming Deadlines */}
        <section className="glass-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[19px] font-bold text-[var(--text)]">
              Upcoming deadlines
            </h2>
            <Link
              href="/tasks"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <div className="glass-inner mt-5 rounded-[14px] border-dashed px-4 py-8 text-center">
              <p className="text-sm text-[var(--muted)]">
                No upcoming deadlines right now. Add a task with a due date to see it here.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {upcomingDeadlines.map((task) => {
                const overdue = task.due_date ? task.due_date < todayStr : false;
                const subject = Array.isArray(task.subjects)
                  ? task.subjects[0]
                  : task.subjects;
                const pColor = priorityColorVar(task.priority);
                return (
                  <div
                    key={task.id}
                    className="glass-inner flex items-center gap-3.5 rounded-[14px] px-4 py-3.5"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: subject?.color ?? "var(--accent)" }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-[var(--text)]">
                        {task.title}
                      </p>
                      <p className="text-[13px] text-[var(--muted)]">
                        {subject?.name ?? "No subject"}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5 text-[13px] text-[var(--muted)]">
                      <span
                        className={overdue ? "font-semibold" : ""}
                        style={overdue ? { color: "var(--hi)" } : undefined}
                      >
                        {overdue ? "Overdue · " : ""}
                        {task.due_date}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize"
                        style={{
                          background: `color-mix(in srgb, ${pColor} 16%, transparent)`,
                          color: pColor,
                        }}
                      >
                        {task.priority}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Getting Started Checklist */}
        {showChecklist && (
          <section className="glass-card p-6">
            <h2 className="text-[19px] font-bold text-[var(--text)]">
              Getting started
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {doneCount} of {checklist.length} steps done
            </p>
            <div
              className="mt-3.5 h-2 overflow-hidden rounded-full"
              style={{ background: "var(--accent-soft)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: "linear-gradient(90deg, #5b4bf5, #8b3ff0)",
                }}
              />
            </div>
            <ul className="mt-4 space-y-2.5">
              {checklist.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={`glass-inner flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm transition hover:border-[var(--accent)] ${
                      item.done
                        ? "text-[var(--muted)] line-through"
                        : "font-medium text-[var(--text)]"
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2
                        className="h-[18px] w-[18px] shrink-0"
                        style={{ color: "var(--ok)" }}
                      />
                    ) : (
                      <Circle className="h-[18px] w-[18px] shrink-0 text-[var(--muted)]" />
                    )}
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
