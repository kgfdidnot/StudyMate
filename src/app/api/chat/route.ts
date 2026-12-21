import { createClient } from "@/lib/supabase/server";
import { chatMessageSchema } from "@/lib/validators";
import { buildChatSystemPrompt } from "@/lib/chat-context";
import { callOpenRouterStream, type OpenRouterMessage } from "@/lib/openrouter";
import { ServerTimer } from "@/lib/timing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const timer = new ServerTimer();
  const supabase = await createClient();

  const {
    data: { user },
  } = await timer.measure("auth", () => supabase.auth.getUser());
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = await request.json().catch(() => null);
  const parsed = chatMessageSchema.safeParse(body);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        error: parsed.error.issues[0]?.message ?? "Invalid message",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  const { message, noteId } = parsed.data;
  let sessionId = parsed.data.sessionId ?? null;
  let createdSession: { id: string; user_id: string; title: string; created_at: string } | null =
    null;

  // Create session on first message
  if (!sessionId) {
    const title = message.slice(0, 40) + (message.length > 40 ? "…" : "");
    const { data: newSession, error: sessionError } = await timer.measure(
      "db_session",
      () =>
        supabase
          .from("chat_sessions")
          .insert({ user_id: user.id, title })
          .select("id, user_id, title, created_at")
          .single()
    );

    if (sessionError || !newSession) {
      return new Response(
        JSON.stringify({ error: "Could not start a new chat session." }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
    sessionId = newSession.id;
    createdSession = newSession;
  }

  // Load recent history & build context in parallel
  const [historyRes, systemPrompt] = await timer.measure("context", () =>
    Promise.all([
      supabase
        .from("chat_messages")
        .select("role, content")
        .eq("session_id", sessionId!)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(8),
      buildChatSystemPrompt(user.id, noteId),
    ])
  );

  const history: OpenRouterMessage[] = (historyRes.data ?? [])
    .reverse()
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  // Do NOT block reply on DB write: save user message in the background
  const activeSessionId = sessionId!;
  void supabase
    .from("chat_messages")
    .insert({
      session_id: activeSessionId,
      user_id: user.id,
      role: "user",
      content: message,
    })
    .then(({ error }) => {
      if (error) console.error("Failed to save user message:", error);
    });

  let upstream: Response;
  try {
    upstream = await timer.measure("openrouter", () =>
      callOpenRouterStream([
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: message },
      ])
    );
  } catch (err) {
    console.error("Chat AI error:", err);
    return new Response(
      JSON.stringify({
        error: "The AI is busy right now. Please try again in a moment.",
      }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial metadata event so the client immediately gets the session ID
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({
            type: "meta",
            sessionId: activeSessionId,
            session: createdSession,
          })}\n\n`
        )
      );

      const reader = upstream.body?.getReader();
      if (!reader) {
        controller.close();
        return;
      }

      let fullReply = "";
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") continue;

            try {
              const json = JSON.parse(payload);
              const delta = json.choices?.[0]?.delta?.content;
              if (typeof delta === "string" && delta.length > 0) {
                fullReply += delta;
                controller.enqueue(
                  encoder.encode(
                    `data: ${JSON.stringify({ type: "delta", content: delta })}\n\n`
                  )
                );
              }
            } catch {
              // Ignore partial/keepalive JSON chunks
            }
          }
        }

        // Save assistant message after streaming ends
        if (fullReply.trim()) {
          const { error } = await supabase.from("chat_messages").insert({
            session_id: activeSessionId,
            user_id: user.id,
            role: "assistant",
            content: fullReply,
          });
          if (error) console.error("Failed to save assistant message:", error);
        }

        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "done" })}\n\n`)
        );
      } catch (err) {
        console.error("Stream error:", err);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: "error",
              error: "Stream interrupted. Please try again.",
            })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "Server-Timing": timer.header(),
    },
  });
}
