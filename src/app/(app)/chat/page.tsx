"use client";

import { useEffect, useState, useRef } from "react";
import useSWR from "swr";
import dynamic from "next/dynamic";
import {
  Sparkles,
  Plus,
  Trash2,
  Send,
  Loader2,
  MessageSquare,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import type { ChatMessage, ChatSession, Note } from "@/lib/types";
import { fetcher } from "@/lib/fetcher";

const ReactMarkdown = dynamic(() => import("react-markdown"), {
  ssr: false,
});

const SUGGESTED_PROMPTS = [
  "What should I study today?",
  "Make a study plan for my tasks",
  "Explain this topic simply",
  "Quiz me on my notes",
];

export default function ChatPage() {
  const {
    data: sessData,
    isLoading: sessLoading,
    mutate: mutateSessions,
  } = useSWR<{ sessions: ChatSession[] }>("/api/chat/sessions", fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });
  const { data: notesData } = useSWR<{ notes: Note[] }>("/api/notes", fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const notes = notesData?.notes ?? [];
  const loadingSessions = sessLoading && !sessData;

  useEffect(() => {
    if (sessData?.sessions) {
      setSessions(sessData.sessions);
    }
  }, [sessData]);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState("");

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function selectSession(id: string) {
    setActiveSessionId(id);
    setErrorMsg(null);
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/chat/sessions/${id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMessages(data.messages ?? []);
    } catch {
      toast.error("Could not load messages.");
    } finally {
      setLoadingMessages(false);
    }
  }

  function startNewChat() {
    setActiveSessionId(null);
    setMessages([]);
    setErrorMsg(null);
  }

  async function handleDeleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (!window.confirm("Delete this chat conversation?")) return;
    try {
      const res = await fetch(`/api/chat/sessions/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSessions((prev) => prev.filter((s) => s.id !== id));
      void mutateSessions(
        (curr) => ({
          sessions: (curr?.sessions ?? []).filter((s) => s.id !== id),
        }),
        false
      );
      if (activeSessionId === id) {
        startNewChat();
      }
      toast.success("Chat deleted.");
    } catch {
      toast.error("Could not delete chat.");
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    setSending(true);

    const tempId = `temp-${Date.now()}`;
    const tempUserMsg: ChatMessage = {
      id: tempId,
      session_id: activeSessionId ?? "temp",
      user_id: "me",
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setInput("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          message: trimmed,
          noteId: selectedNoteId || null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "The AI is busy right now. Please try again.");
      }

      const contentType = res.headers.get("content-type") ?? "";
      if (!contentType.includes("text/event-stream") || !res.body) {
        const data = await res.json();
        if (data.session) {
          setSessions((prev) => [data.session, ...prev]);
          setActiveSessionId(data.session.id);
        }
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          ...(data.messages ?? []),
        ]);
        return;
      }

      const assistantTempId = `temp-ai-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: assistantTempId,
          session_id: activeSessionId ?? "temp",
          user_id: "ai",
          role: "assistant",
          content: "",
          created_at: new Date().toISOString(),
        },
      ]);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const event of events) {
          const line = event.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.type === "meta" && parsed.session) {
              setSessions((prev) => [parsed.session, ...prev]);
              setActiveSessionId(parsed.session.id);
            } else if (parsed.type === "delta" && parsed.content) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantTempId
                    ? { ...m, content: m.content + parsed.content }
                    : m
                )
              );
            } else if (parsed.type === "error") {
              throw new Error(parsed.error || "Stream interrupted.");
            }
          } catch (innerErr) {
            if (innerErr instanceof Error && innerErr.message.includes("Stream")) {
              throw innerErr;
            }
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "The AI is busy right now. Please try again.";
      setErrorMsg(msg);
      toast.error(msg);
      setMessages((prev) => prev.filter((m) => m.id !== tempId && !m.id.startsWith("temp-ai-")));
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <div className="flex h-[calc(100vh-9.5rem)] flex-col gap-4 md:flex-row">
      {/* Left: Sessions List */}
      <aside className="glass-card flex w-full shrink-0 flex-col p-3 md:w-64">
        <button
          type="button"
          onClick={startNewChat}
          className="btn-primary inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>

        <div className="mt-3 flex gap-1.5 overflow-x-auto md:flex-1 md:flex-col md:overflow-y-auto md:overflow-x-hidden">
          {loadingSessions ? (
            <div className="glass-inner h-10 w-full animate-pulse rounded-xl" />
          ) : sessions.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-[var(--muted)]">
              No saved chats yet.
            </p>
          ) : (
            sessions.map((session) => {
              const active = activeSessionId === session.id;
              return (
                <div
                  key={session.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => selectSession(session.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") selectSession(session.id);
                  }}
                  className={`group flex shrink-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
                    active
                      ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                      : "text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                    <span className="truncate">{session.title}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(session.id, e)}
                    aria-label="Delete chat"
                    className="rounded-md p-1 text-[var(--muted)] opacity-70 transition hover:bg-rose-500/15 hover:text-[var(--hi)] md:opacity-0 md:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Chat Pane */}
      <section className="glass-card flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[var(--accent)]" />
            <h1 className="text-base font-semibold text-[var(--text)]">
              AI Study Tutor
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--muted)]" />
            <select
              aria-label="Use a note as context"
              value={selectedNoteId}
              onChange={(e) => setSelectedNoteId(e.target.value)}
              className="glass-input max-w-[200px] rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">No note attached</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-5">
          {loadingMessages ? (
            <div className="flex h-full items-center justify-center text-[var(--muted)]">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  background: "var(--accent-soft)",
                  color: "var(--accent)",
                }}
              >
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-[var(--text)]">
                Ask your AI Tutor anything
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                I know your subjects, upcoming tasks, and any note you attach above.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="glass-inner rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                        isUser
                          ? "btn-primary"
                          : "glass-inner text-[var(--text)]"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_code]:rounded [&_code]:bg-[var(--accent-soft)] [&_code]:px-1 [&_code]:py-0.5 [&_strong]:font-semibold">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="glass-inner inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm text-[var(--muted)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                    Thinking...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Error banner */}
        {errorMsg && (
          <div
            className="border-t px-4 py-2 text-xs"
            style={{
              background: "color-mix(in srgb, var(--hi) 14%, transparent)",
              borderColor: "color-mix(in srgb, var(--hi) 35%, transparent)",
              color: "var(--hi)",
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-[var(--line)] p-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder="Ask a question about your studies..."
            className="glass-input min-h-[44px] flex-1 rounded-xl px-3.5 py-2 text-sm disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="btn-primary inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl px-4 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
