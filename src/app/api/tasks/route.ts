import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { taskCreateSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const subjectId = searchParams.get("subject_id");

  let query = supabase
    .from("tasks")
    .select("*, subjects(id, name, color)")
    .eq("user_id", user.id)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }
  if (subjectId && subjectId !== "all") {
    query = query.eq("subject_id", subjectId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Could not load tasks." },
      { status: 500 }
    );
  }

  return NextResponse.json({ tasks: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = taskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      subject_id: parsed.data.subject_id || null,
      due_date: parsed.data.due_date || null,
      priority: parsed.data.priority,
      status: parsed.data.status,
    })
    .select("*, subjects(id, name, color)")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not create task." },
      { status: 500 }
    );
  }

  return NextResponse.json({ task: data }, { status: 201 });
}
