import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ServerTimer } from "@/lib/timing";

export async function GET() {
  const timer = new ServerTimer();
  const supabase = await createClient();
  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  const weekLater = new Date(today);
  weekLater.setDate(today.getDate() + 7);
  const weekLaterStr = weekLater.toISOString().slice(0, 10);

  const [subjectsRes, tasksRes, notesRes, notesCountRes, sessionsRes] =
    await timer.measure("db", () =>
      Promise.all([
        supabase
          .from("subjects")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
        supabase
          .from("tasks")
          .select("id, title, due_date, priority, status, subjects(id, name, color)")
          .eq("user_id", user.id)
          .order("due_date", { ascending: true, nullsFirst: false }),
        supabase
          .from("notes")
          .select("id, title, updated_at, subjects(id, name, color)")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false })
          .limit(5),
        supabase
          .from("notes")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
        supabase
          .from("chat_sessions")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id),
      ])
    );

  if (subjectsRes.error || tasksRes.error || notesRes.error || notesCountRes.error) {
    return NextResponse.json(
      { error: "Could not load dashboard stats." },
      { status: 500 }
    );
  }

  const tasks = tasksRes.data ?? [];
  const tasksTodo = tasks.filter((t) => t.status !== "done").length;
  const tasksDone = tasks.filter((t) => t.status === "done").length;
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

  return NextResponse.json(
    {
      stats: {
        subjects: subjectsRes.count ?? 0,
        tasksTodo,
        tasksDone,
        totalTasks: tasks.length,
        dueThisWeek,
        notes: notesCountRes.count ?? 0,
        chatSessions: sessionsRes.count ?? 0,
      },
      upcomingDeadlines,
      recentNotes: notesRes.data ?? [],
    },
    {
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}
