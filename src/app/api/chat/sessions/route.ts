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

  const { data, error } = await timer.measure("db", () =>
    supabase
      .from("chat_sessions")
      .select("id, user_id, title, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)
  );

  if (error) {
    return NextResponse.json(
      { error: "Could not load chat sessions." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { sessions: data ?? [] },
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

  const body = await request.json().catch(() => ({}));
  const title =
    typeof body?.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 60)
      : "New chat";

  const { data, error } = await timer.measure("db_insert", () =>
    supabase
      .from("chat_sessions")
      .insert({ user_id: user.id, title })
      .select("id, user_id, title, created_at")
      .single()
  );

  if (error) {
    return NextResponse.json(
      { error: "Could not create chat session." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { session: data },
    {
      status: 201,
      headers: {
        "Server-Timing": timer.header(),
        "Cache-Control": "private, no-store",
      },
    }
  );
}
