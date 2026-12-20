import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chatMessageSchema } from "@/lib/validators";
import { buildChatSystemPrompt } from "@/lib/chat-context";
import { callOpenRouter, type OpenRouterMessage } from "@/lib/openrouter";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = chatMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message" },
      { status: 400 }
    );
  }

  const { message, noteId } = parsed.data;
  let sessionId = parsed.data.sessionId ?? null;
  let createdSession = null;

  // Create a session automatically on the first message
  if (!sessionId) {
    const title = message.slice(0, 40) + (message.length > 40 ? "…" : "");
    const { data: newSession, error: sessionError } = await supabase
      .from("chat_sessions")
      .insert({ user_id: user.id, title })
      .select()
      .single();

    if (sessionError || !newSession) {
      return NextResponse.json(
        { error: "Could not start a new chat session." },
        { status: 500 }
      );
    }
    sessionId = newSession.id;
    createdSession = newSession;
  } else {
    const { data: existing } = await supabase
      .from("chat_sessions")
      .select("id")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .single();
    if (!existing) {
      return NextResponse.json({ error: "Chat session not found." }, { status: 404 });
    }
  }

  // Load last 10 messages for conversation continuity
  const { data: historyRows } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("session_id", sessionId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const history: OpenRouterMessage[] = (historyRows ?? [])
    .reverse()
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  // Build context-aware system prompt
  const systemPrompt = await buildChatSystemPrompt(user.id, noteId);

  let reply = "";
  try {
    reply = await callOpenRouter([
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: message },
    ]);
  } catch (err) {
    console.error("Chat AI error:", err);
    return NextResponse.json(
      { error: "The AI is busy right now. Please try again in a moment." },
      { status: 502 }
    );
  }

  if (!reply.trim()) {
    reply = "I didn't get a response back. Please try asking again.";
  }

  // Save both user message and assistant reply
  const { data: savedRows, error: saveError } = await supabase
    .from("chat_messages")
    .insert([
      {
        session_id: sessionId,
        user_id: user.id,
        role: "user",
        content: message,
      },
      {
        session_id: sessionId,
        user_id: user.id,
        role: "assistant",
        content: reply,
      },
    ])
    .select()
    .order("created_at", { ascending: true });

  if (saveError) {
    return NextResponse.json(
      { error: "Reply received, but could not save chat history." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    sessionId,
    session: createdSession,
    messages: savedRows ?? [],
    reply,
  });
}
