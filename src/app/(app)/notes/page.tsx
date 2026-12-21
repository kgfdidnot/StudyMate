"use client";

import { useEffect, useState, useCallback } from "react";
import { FileText, Plus, Search, Trash2, Save, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Note, Subject } from "@/lib/types";
import { EmptyState } from "@/components/EmptyState";

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const [subjectFilter, setSubjectFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (subjectFilter !== "all") params.set("subject_id", subjectFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const [notesRes, subjectsRes] = await Promise.all([
        fetch(`/api/notes?${params.toString()}`),
        fetch("/api/subjects"),
      ]);
      const notesData = await notesRes.json();
      const subjectsData = await subjectsRes.json();
      if (!notesRes.ok) throw new Error(notesData.error);
      setNotes(notesData.notes ?? []);
      setSubjects(subjectsData.subjects ?? []);
    } catch {
      toast.error("Could not load notes.");
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  async function selectNote(note: Note) {
    setSelectedId(note.id);
    setTitle(note.title);
    setSubjectId(note.subject_id ?? "");
    setSavedFlag(false);

    if (note.content !== undefined) {
      setContent(note.content);
      return;
    }

    setContent("");
    try {
      const res = await fetch(`/api/notes/${note.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setContent(data.note?.content ?? "");
      setNotes((prev) =>
        prev.map((n) =>
          n.id === note.id ? { ...n, content: data.note?.content ?? "" } : n
        )
      );
    } catch {
      toast.error("Could not load note content.");
    }
  }

  async function handleCreate() {
    setSaving(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Untitled note",
          content: "",
          subject_id: subjectFilter !== "all" ? subjectFilter : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create note");
      setNotes((prev) => [data.note, ...prev]);
      selectNote(data.note);
      toast.success("New note created!");
    } catch {
      toast.error("Could not create note.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSave() {
    if (!selectedId) return;
    if (!title.trim()) {
      toast.error("Note title cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/notes/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content,
          subject_id: subjectId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save note");
      setNotes((prev) =>
        prev.map((n) => (n.id === selectedId ? data.note : n))
      );
      setSavedFlag(true);
      toast.success("Note saved!");
      setTimeout(() => setSavedFlag(false), 2000);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save note");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, noteTitle: string) {
    if (!window.confirm(`Delete "${noteTitle}"?`)) return;
    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (selectedId === id) {
        setSelectedId(null);
        setTitle("");
        setContent("");
        setSubjectId("");
      }
      toast.success("Note deleted.");
    } catch {
      toast.error("Could not delete note.");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Notes
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Write and search your study notes. You can also share them with the AI Tutor.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreate}
          disabled={saving}
          className="btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          New note
        </button>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            aria-label="Search notes"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="glass-input min-h-[42px] w-full rounded-xl py-2 pl-10 pr-3 text-sm"
          />
        </div>
        <select
          aria-label="Filter notes by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="glass-input min-h-[42px] rounded-xl px-3 py-2 text-sm"
        >
          <option value="all">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="glass-card h-64 animate-pulse" />
            <div className="glass-card h-64 animate-pulse lg:col-span-2" />
          </div>
        ) : notes.length === 0 && !selectedId ? (
          <EmptyState
            icon={FileText}
            title="No notes yet"
            description="Create your first study note to summarise lectures, formulas, or exam revision points."
            actionLabel="Create your first note"
            onAction={handleCreate}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Notes List */}
            <div className="space-y-2.5 lg:max-h-[68vh] lg:overflow-y-auto lg:pr-1">
              {notes.map((note) => {
                const active = selectedId === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => selectNote(note)}
                    className="glass-card-hover w-full p-4 text-left"
                    style={
                      active
                        ? {
                            borderColor: "var(--accent)",
                            background: "var(--accent-soft)",
                          }
                        : undefined
                    }
                  >
                    <p className="truncate font-semibold text-[var(--text)]">
                      {note.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">
                      {note.content || "Empty note"}
                    </p>
                    {note.subjects && (
                      <span
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `${note.subjects.color}22`,
                          color: note.subjects.color,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: note.subjects.color }}
                        />
                        {note.subjects.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Editor Pane */}
            <div className="glass-card p-5 lg:col-span-2">
              {!selectedId ? (
                <div className="flex h-64 flex-col items-center justify-center text-center text-[var(--muted)]">
                  <FileText className="h-10 w-10 opacity-40" />
                  <p className="mt-3 text-sm">
                    Select a note from the list or click &ldquo;New note&rdquo; to start writing.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Note subject"
                      value={subjectId}
                      onChange={(e) => setSubjectId(e.target.value)}
                      className="glass-input rounded-xl px-3 py-1.5 text-sm"
                    >
                      <option value="">No subject</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(selectedId, title || "this note")}
                        aria-label="Delete note"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition hover:bg-rose-500/10"
                        style={{
                          borderColor:
                            "color-mix(in srgb, var(--hi) 35%, transparent)",
                          color: "var(--hi)",
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-primary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-sm font-semibold disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : savedFlag ? (
                          <Check className="h-4 w-4" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {savedFlag ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    aria-label="Note title"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setSavedFlag(false);
                    }}
                    placeholder="Note title"
                    className="font-display w-full border-b border-[var(--line)] bg-transparent pb-2 text-2xl font-bold text-[var(--text)] outline-none focus:border-[var(--accent)]"
                  />

                  <textarea
                    aria-label="Note content"
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      setSavedFlag(false);
                    }}
                    rows={12}
                    placeholder="Start writing your notes here..."
                    className="glass-input w-full resize-y rounded-xl p-3.5 text-base leading-relaxed"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
