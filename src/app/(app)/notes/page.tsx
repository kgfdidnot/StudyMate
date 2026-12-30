"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import useSWR from "swr";
import { FileText, Plus, Search, Trash2, Save, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Note, Subject } from "@/lib/types";
import { fetcher } from "@/lib/fetcher";
import { EmptyState } from "@/components/EmptyState";

export default function NotesPage() {
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Only debounce typing in the search box — initial load fires immediately (0ms)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const notesKey = useMemo(() => {
    const params = new URLSearchParams();
    if (subjectFilter !== "all") params.set("subject_id", subjectFilter);
    if (debouncedQuery) params.set("q", debouncedQuery);
    const qs = params.toString();
    return qs ? `/api/notes?${qs}` : "/api/notes";
  }, [subjectFilter, debouncedQuery]);

  const {
    data: notesData,
    isLoading: notesLoading,
    mutate: mutateNotes,
  } = useSWR<{ notes: Note[] }>(notesKey, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });
  const { data: subjectsData } = useSWR<{ subjects: Subject[] }>(
    "/api/subjects",
    fetcher,
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  const notes = notesData?.notes ?? [];
  const subjects = subjectsData?.subjects ?? [];
  const loading = notesLoading && !notesData;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  // Tracks which temp draft ID mapped to a real server ID
  const contentCacheRef = useRef<Record<string, string>>({});

  async function selectNote(note: Note) {
    setSelectedId(note.id);
    setTitle(note.title);
    setSubjectId(note.subject_id ?? "");
    setSavedFlag(false);

    if (note.content !== undefined) {
      contentCacheRef.current[note.id] = note.content;
      setContent(note.content);
      return;
    }

    if (contentCacheRef.current[note.id] !== undefined) {
      setContent(contentCacheRef.current[note.id]);
      return;
    }

    if (note.id.startsWith("draft-")) {
      setContent("");
      return;
    }

    setContent("");
    setLoadingContent(true);
    try {
      const res = await fetch(`/api/notes/${note.id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const loadedContent = json.note?.content ?? "";
      contentCacheRef.current[note.id] = loadedContent;
      setContent(loadedContent);
      void mutateNotes(
        (curr) => ({
          notes: (curr?.notes ?? []).map((n) =>
            n.id === note.id ? { ...n, content: loadedContent } : n
          ),
        }),
        false
      );
    } catch {
      toast.error("Could not load note content.");
    } finally {
      setLoadingContent(false);
    }
  }

  /**
   * Instant "New note": opens the editor IMMEDIATELY with a local draft,
   * then creates the database row quietly in the background.
   */
  function handleCreate() {
    const tempId = `draft-${Date.now()}`;
    const targetSubjectId = subjectFilter !== "all" ? subjectFilter : null;
    const matchedSubject = targetSubjectId
      ? subjects.find((s) => s.id === targetSubjectId) ?? null
      : null;

    const draftNote: Note = {
      id: tempId,
      user_id: "",
      subject_id: targetSubjectId,
      title: "Untitled note",
      content: "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      subjects: matchedSubject
        ? {
            id: matchedSubject.id,
            name: matchedSubject.name,
            color: matchedSubject.color,
          }
        : null,
    };

    // Instant UI update (0ms)
    contentCacheRef.current[tempId] = "";
    void mutateNotes((curr) => ({ notes: [draftNote, ...(curr?.notes ?? [])] }), false);
    setSelectedId(tempId);
    setTitle("Untitled note");
    setContent("");
    setSubjectId(targetSubjectId ?? "");
    setSavedFlag(false);
    requestAnimationFrame(() => titleInputRef.current?.select());

    // Create on server in the background
    void (async () => {
      try {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Untitled note",
            content: "",
            subject_id: targetSubjectId,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not create note");
        const created: Note = json.note;
        contentCacheRef.current[created.id] = created.content ?? "";

        void mutateNotes(
          (curr) => ({
            notes: (curr?.notes ?? []).map((n) =>
              n.id === tempId ? created : n
            ),
          }),
          false
        );
        setSelectedId((curr) => (curr === tempId ? created.id : curr));
      } catch {
        void mutateNotes(
          (curr) => ({ notes: (curr?.notes ?? []).filter((n) => n.id !== tempId) }),
          false
        );
        setSelectedId((curr) => (curr === tempId ? null : curr));
        toast.error("Could not create note.");
      }
    })();
  }

  async function handleSave() {
    if (!selectedId) return;
    if (selectedId.startsWith("draft-")) {
      toast.message("Creating note, please wait a moment...");
      return;
    }
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Note title cannot be empty.");
      return;
    }

    setSaving(true);
    const previous = notes;
    const matchedSubject = subjects.find((s) => s.id === subjectId) ?? null;
    contentCacheRef.current[selectedId] = content;
    void mutateNotes(
      {
        notes: notes.map((n) =>
          n.id === selectedId
            ? {
                ...n,
                title: trimmedTitle,
                content,
                subject_id: subjectId || null,
                subjects: matchedSubject
                  ? {
                      id: matchedSubject.id,
                      name: matchedSubject.name,
                      color: matchedSubject.color,
                    }
                  : null,
              }
            : n
        ),
      },
      false
    );

    try {
      const res = await fetch(`/api/notes/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          content,
          subject_id: subjectId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save note");
      void mutateNotes(
        (curr) => ({
          notes: (curr?.notes ?? []).map((n) =>
            n.id === selectedId ? json.note : n
          ),
        }),
        false
      );
      setSavedFlag(true);
      toast.success("Note saved!");
      setTimeout(() => setSavedFlag(false), 2000);
    } catch (err) {
      void mutateNotes({ notes: previous }, false);
      toast.error(err instanceof Error ? err.message : "Could not save note");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, noteTitle: string) {
    if (!window.confirm(`Delete "${noteTitle}"?`)) return;
    const previous = notes;
    void mutateNotes({ notes: notes.filter((n) => n.id !== id) }, false);
    if (selectedId === id) {
      setSelectedId(null);
      setTitle("");
      setContent("");
      setSubjectId("");
    }

    if (id.startsWith("draft-")) return;

    try {
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Note deleted.");
    } catch {
      void mutateNotes({ notes: previous }, false);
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
          className="btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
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
                    ref={titleInputRef}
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

                  {loadingContent ? (
                    <div className="glass-inner h-64 animate-pulse rounded-xl" />
                  ) : (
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
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
