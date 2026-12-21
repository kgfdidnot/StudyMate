import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { noteUpdateSchema } from "@/lib/validators";
import { ServerTimer } from "@/lib/timing";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const timer = new ServerTimer();
  const supabase = await createClient();

  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { data, error } = await timer.measure("db", () =>
    supabase
      .from("notes")
      .select(
        "id, user_id, subject_id, title, content, created_at, updated_at, subjects(id, name, color)"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .single()
  );

  if (error || !data) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }

  return NextResponse.json(
    { note: data },
    {
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const timer = new ServerTimer();
  const supabase = await createClient();

  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = noteUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.content !== undefined) updates.content = parsed.data.content;
  if (parsed.data.subject_id !== undefined)
    updates.subject_id = parsed.data.subject_id || null;

  const { data, error } = await timer.measure("db_update", () =>
    supabase
      .from("notes")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select(
        "id, user_id, subject_id, title, content, created_at, updated_at, subjects(id, name, color)"
      )
      .single()
  );

  if (error || !data) {
    return NextResponse.json(
      { error: "Note not found or could not be updated." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    { note: data },
    {
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const timer = new ServerTimer();
  const supabase = await createClient();

  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { error } = await timer.measure("db_delete", () =>
    supabase.from("notes").delete().eq("id", id).eq("user_id", user.id)
  );

  if (error) {
    return NextResponse.json(
      { error: "Could not delete note." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true },
    {
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}
