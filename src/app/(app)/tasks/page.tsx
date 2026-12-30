"use client";

import { useState, useMemo } from "react";
import useSWR from "swr";
import {
  CheckSquare,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  Loader2,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import type { Subject, Task, TaskPriority, TaskStatus } from "@/lib/types";
import { fetcher } from "@/lib/fetcher";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";

function priorityColorVar(priority: TaskPriority): string {
  if (priority === "high") return "var(--hi)";
  if (priority === "medium") return "var(--md)";
  return "var(--lo)";
}

function isOverdue(task: Task): boolean {
  if (!task.due_date || task.status === "done") return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.due_date < today;
}

export default function TasksPage() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");

  const tasksKey = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (subjectFilter !== "all") params.set("subject_id", subjectFilter);
    const qs = params.toString();
    return qs ? `/api/tasks?${qs}` : "/api/tasks";
  }, [statusFilter, subjectFilter]);

  const {
    data: tasksData,
    isLoading: tasksLoading,
    mutate: mutateTasks,
  } = useSWR<{ tasks: Task[] }>(tasksKey, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });
  const { data: subjectsData } = useSWR<{ subjects: Subject[] }>(
    "/api/subjects",
    fetcher,
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  const tasks = tasksData?.tasks ?? [];
  const subjects = subjectsData?.subjects ?? [];
  const loading = tasksLoading && !tasksData;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [status, setStatus] = useState<TaskStatus>("todo");

  function openCreate() {
    setEditing(null);
    setTitle("");
    setDescription("");
    setSubjectId(subjectFilter !== "all" ? subjectFilter : "");
    setDueDate("");
    setPriority("medium");
    setStatus("todo");
    setModalOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setTitle(task.title);
    setDescription(task.description ?? "");
    setSubjectId(task.subject_id ?? "");
    setDueDate(task.due_date ?? "");
    setPriority(task.priority);
    setStatus(task.status);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Task title is required.");
      return;
    }

    const previous = tasks;
    const matchedSubject = subjects.find((s) => s.id === subjectId) ?? null;
    setModalOpen(false);
    setSaving(true);

    if (editing) {
      const optimistic: Task = {
        ...editing,
        title: trimmedTitle,
        description: description.trim() || null,
        subject_id: subjectId || null,
        due_date: dueDate || null,
        priority,
        status,
        subjects: matchedSubject
          ? {
              id: matchedSubject.id,
              name: matchedSubject.name,
              color: matchedSubject.color,
            }
          : null,
      };
      void mutateTasks(
        { tasks: tasks.map((t) => (t.id === editing.id ? optimistic : t)) },
        false
      );

      try {
        const res = await fetch(`/api/tasks/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: trimmedTitle,
            description: description.trim() || null,
            subject_id: subjectId || null,
            due_date: dueDate || null,
            priority,
            status,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Could not save task");
        void mutateTasks();
        toast.success("Task updated!");
      } catch (err) {
        void mutateTasks({ tasks: previous }, false);
        toast.error(err instanceof Error ? err.message : "Could not save task");
      } finally {
        setSaving(false);
      }
      return;
    }

    const tempId = `temp-${Date.now()}`;
    const optimisticNew: Task = {
      id: tempId,
      user_id: "",
      subject_id: subjectId || null,
      title: trimmedTitle,
      description: description.trim() || null,
      due_date: dueDate || null,
      priority,
      status,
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
    void mutateTasks({ tasks: [optimisticNew, ...tasks] }, false);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmedTitle,
          description: description.trim() || null,
          subject_id: subjectId || null,
          due_date: dueDate || null,
          priority,
          status,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not save task");
      void mutateTasks(
        (curr) => ({
          tasks: (curr?.tasks ?? []).map((t) =>
            t.id === tempId ? json.task : t
          ),
        }),
        false
      );
      toast.success("Task added!");
    } catch (err) {
      void mutateTasks({ tasks: previous }, false);
      toast.error(err instanceof Error ? err.message : "Could not save task");
    } finally {
      setSaving(false);
    }
  }

  async function toggleDone(task: Task) {
    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    const previous = tasks;
    void mutateTasks(
      {
        tasks: tasks.map((t) =>
          t.id === task.id ? { ...t, status: nextStatus } : t
        ),
      },
      false
    );
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error();
      toast.success(
        nextStatus === "done" ? "Marked as done!" : "Moved back to To Do"
      );
    } catch {
      void mutateTasks({ tasks: previous }, false);
      toast.error("Could not update task status.");
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    const previous = tasks;
    void mutateTasks({ tasks: tasks.filter((t) => t.id !== task.id) }, false);
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success("Task deleted.");
    } catch {
      void mutateTasks({ tasks: previous }, false);
      toast.error("Could not delete task.");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)]">
            Tasks
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Track your assignments, readings, and upcoming deadlines.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          Add task
        </button>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="glass-input min-h-[40px] rounded-xl px-3 py-1.5 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
        </select>

        <select
          aria-label="Filter by subject"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="glass-input min-h-[40px] rounded-xl px-3 py-1.5 text-sm"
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
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card h-20 animate-pulse" />
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={CheckSquare}
            title="No tasks found"
            description="Add a task or assignment with a due date so you stay on top of your deadlines."
            actionLabel="Add your first task"
            onAction={openCreate}
          />
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => {
              const overdue = isOverdue(task);
              const done = task.status === "done";
              const pColor = priorityColorVar(task.priority);
              return (
                <div
                  key={task.id}
                  className="glass-card-hover flex items-start justify-between gap-3 p-4"
                  style={
                    overdue
                      ? {
                          borderColor:
                            "color-mix(in srgb, var(--hi) 45%, transparent)",
                        }
                      : undefined
                  }
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleDone(task)}
                      aria-label={done ? "Mark as to do" : "Mark as done"}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                        done
                          ? "btn-primary border-transparent"
                          : "border-[var(--line)] bg-[var(--inner)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {done && <Check className="h-4 w-4" />}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-base font-semibold ${
                          done
                            ? "text-[var(--muted)] line-through"
                            : "text-[var(--text)]"
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 line-clamp-2 text-sm text-[var(--muted)]">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
                        {task.subjects && (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5"
                            style={{
                              backgroundColor: `${task.subjects.color}22`,
                              color: task.subjects.color,
                            }}
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: task.subjects.color }}
                            />
                            {task.subjects.name}
                          </span>
                        )}
                        <span
                          className="rounded-full px-2.5 py-0.5 capitalize"
                          style={{
                            background: `color-mix(in srgb, ${pColor} 16%, transparent)`,
                            color: pColor,
                          }}
                        >
                          {task.priority}
                        </span>
                        {task.due_date && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                            style={
                              overdue
                                ? {
                                    background:
                                      "color-mix(in srgb, var(--hi) 16%, transparent)",
                                    color: "var(--hi)",
                                  }
                                : {
                                    background: "var(--inner)",
                                    color: "var(--muted)",
                                    border: "1px solid var(--line)",
                                  }
                            }
                          >
                            <Calendar className="h-3 w-3" />
                            {overdue ? "Overdue · " : ""}
                            {task.due_date}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(task)}
                      aria-label={`Edit ${task.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text)]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      aria-label={`Delete ${task.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] transition hover:bg-rose-500/15 hover:text-[var(--hi)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        title={editing ? "Edit task" : "Add task"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="task-title"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish Lab 3 report"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="mb-1.5 block text-sm font-medium text-[var(--text)]"
            >
              Description (optional)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Any details to remember"
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-base"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-subject"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Subject
              </label>
              <select
                id="task-subject"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="">No subject</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-due"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="task-priority"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-status"
                className="mb-1.5 block text-sm font-medium text-[var(--text)]"
              >
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="glass-input w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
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
              {editing ? "Save changes" : "Add task"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
