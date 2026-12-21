export interface Subject {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  task_count?: number;
  note_count?: number;
}

export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "in_progress" | "done";

export interface Task {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  subjects?: { id: string; name: string; color: string } | null;
}

export interface Note {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  content?: string;
  created_at: string;
  updated_at: string;
  subjects?: { id: string; name: string; color: string } | null;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}
