import { z } from "zod";

// Shared colour palette for subjects
export const SUBJECT_COLORS = [
  "#6366f1", // indigo
  "#0ea5e9", // sky
  "#10b981", // emerald
  "#f59e0b", // amber
  "#ef4444", // red
  "#ec4899", // pink
  "#8b5cf6", // violet
  "#14b8a6", // teal
] as const;

// SUBJECTS
export const subjectCreateSchema = z.object({
  name: z.string().trim().min(1, "Subject name is required").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Please pick a valid colour")
    .default("#6366f1"),
});

export const subjectUpdateSchema = subjectCreateSchema.partial();

// TASKS
export const taskPrioritySchema = z.enum(["low", "medium", "high"]);
export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);

export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(120),
  description: z.string().trim().max(500).optional().nullable(),
  subject_id: z.string().uuid().optional().nullable().or(z.literal("")),
  due_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional()
    .nullable()
    .or(z.literal("")),
  priority: taskPrioritySchema.default("medium"),
  status: taskStatusSchema.default("todo"),
});

export const taskUpdateSchema = taskCreateSchema.partial();

// NOTES
export const noteCreateSchema = z.object({
  title: z.string().trim().min(1, "Note title is required").max(120),
  content: z.string().max(20000).default(""),
  subject_id: z.string().uuid().optional().nullable().or(z.literal("")),
});

export const noteUpdateSchema = noteCreateSchema.partial();

// SETTINGS / PROFILE
export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(80),
  education_level: z.string().trim().max(80).optional().nullable(),
});

// CHAT
export const chatMessageSchema = z.object({
  sessionId: z.string().uuid().optional().nullable(),
  message: z.string().trim().min(1, "Message cannot be empty").max(4000),
  noteId: z.string().uuid().optional().nullable(),
});
