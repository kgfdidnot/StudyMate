"use client";

import { useEffect, useState } from "react";
import { FolderKanban, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Subject } from "@/lib/types";
import { SUBJECT_COLORS } from "@/lib/validators";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(SUBJECT_COLORS[0]);

  async function loadSubjects() {
    try {
      const res = await fetch("/api/subjects");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load subjects");
      setSubjects(data.subjects ?? []);
    } catch {
      toast.error("Could not load subjects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSubjects();
  }, []);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setColor(SUBJECT_COLORS[0]);
    setModalOpen(true);
  }

  function openEdit(subject: Subject) {
    setEditing(subject);
    setName(subject.name);
    setDescription(subject.description ?? "");
    setColor(subject.color);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Subject name is required.");
      return;
    }

    setSaving(true);
    try {
      const url = editing ? `/api/subjects/${editing.id}` : "/api/subjects";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          color,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save subject");

      if (editing) {
        setSubjects((prev) =>
          prev.map((s) => (s.id === editing.id ? { ...s, ...data.subject } : s))
        );
        toast.success("Subject updated!");
      } else {
        setSubjects((prev) => [data.subject, ...prev]);
        toast.success("Subject added!");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save subject");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(subject: Subject) {
    if (
      !window.confirm(
        `Delete "${subject.name}"? Tasks and notes in this subject will be kept, just unassigned.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/subjects/${subject.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setSubjects((prev) => prev.filter((s) => s.id !== subject.id));
      toast.success("Subject deleted.");
    } catch {
      toast.error("Could not delete subject.");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Subjects
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Organise your courses by colour to keep tasks and notes tidy.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Add subject
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card h-36 animate-pulse p-5" />
            ))}
          </div>
        ) : subjects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No subjects yet"
            description="Add your first course or subject so you can group your tasks, notes, and AI tutor help."
            actionLabel="Add your first subject"
            onAction={openCreate}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => (
              <div
                key={subject.id}
                className="glass-card-hover relative flex flex-col justify-between overflow-hidden p-5"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: subject.color }}
                />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: subject.color }}
                      />
                      <h2 className="text-lg font-semibold text-[var(--text)]">
                        {subject.name}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(subject)}
                        aria-label={`Edit ${subject.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(subject)}
                        aria-label={`Delete ${subject.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-rose-500/15 hover:text-[var(--hi)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {subject.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-[var(--muted)]">
                      {subject.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-4 text-xs font-medium text-[var(--muted)]">
                  <span>{subject.task_count ?? 0} tasks</span>
                  <span>{subject.note_count ?? 0} notes</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? "Edit subject" : "Add subject"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="subject-name"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Subject name
            </label>
            <input
              id="subject-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Structures"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="subject-desc"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Description (optional)
            </label>
            <textarea
              id="subject-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note about this course"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-[var(--text)]">
              Colour
            </span>
            <div className="flex flex-wrap gap-2.5">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Select colour ${c}`}
                  className={`h-8 w-8 rounded-full transition ${
                    color === c
                      ? "ring-2 ring-[var(--text)] ring-offset-2 ring-offset-transparent"
                      : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? "Save changes" : "Add subject"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
