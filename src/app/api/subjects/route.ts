import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { subjectCreateSchema } from "@/lib/validators";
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

  const [subjectsRes, tasksRes, notesRes] = await timer.measure("db", () =>
    Promise.all([
      supabase
        .from("subjects")
        .select("id, user_id, name, description, color, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("tasks")
        .select("subject_id")
        .eq("user_id", user.id)
        .limit(500),
      supabase
        .from("notes")
        .select("subject_id")
        .eq("user_id", user.id)
        .limit(500),
    ])
  );

  if (subjectsRes.error) {
    return NextResponse.json(
      { error: "Could not load subjects." },
      { status: 500 }
    );
  }

  const taskCounts: Record<string, number> = {};
  for (const t of tasksRes.data ?? []) {
    if (t.subject_id) taskCounts[t.subject_id] = (taskCounts[t.subject_id] ?? 0) + 1;
  }
  const noteCounts: Record<string, number> = {};
  for (const n of notesRes.data ?? []) {
    if (n.subject_id) noteCounts[n.subject_id] = (noteCounts[n.subject_id] ?? 0) + 1;
  }

  const subjects = (subjectsRes.data ?? []).map((s) => ({
    ...s,
    task_count: taskCounts[s.id] ?? 0,
    note_count: noteCounts[s.id] ?? 0,
  }));

  return NextResponse.json(
    { subjects },
    {
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  const timer = new ServerTimer();
  const supabase = await createClient();

  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = subjectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { data, error } = await timer.measure("db_insert", () =>
    supabase
      .from("subjects")
      .insert({
        user_id: user.id,
        name: parsed.data.name,
        description: parsed.data.description || null,
        color: parsed.data.color,
      })
      .select("id, user_id, name, description, color, created_at")
      .single()
  );

  if (error) {
    return NextResponse.json(
      { error: "Could not create subject." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { subject: { ...data, task_count: 0, note_count: 0 } },
    {
      status: 201,
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}
