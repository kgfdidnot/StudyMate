import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { noteCreateSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const subjectId = searchParams.get("subject_id");
  const q = searchParams.get("q")?.trim();

  let query = supabase
    .from("notes")
    .select("*, subjects(id, name, color)")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (subjectId && subjectId !== "all") {
    query = query.eq("subject_id", subjectId);
  }
  if (q) {
    query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Could not load notes." },
      { status: 500 }
    );
  }

  return NextResponse.json({ notes: data ?? [] });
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
  const parsed = noteCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title: parsed.data.title,
      content: parsed.data.content,
      subject_id: parsed.data.subject_id || null,
    })
    .select("*, subjects(id, name, color)")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not create note." },
      { status: 500 }
    );
  }

  return NextResponse.json({ note: data }, { status: 201 });
}
