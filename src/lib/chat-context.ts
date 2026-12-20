import { createClient } from "@/lib/supabase/server";

const SYSTEM_PROMPT = `You are StudyMate AI, a friendly, patient study tutor for students.
- Explain concepts in simple language first, then add detail if asked.
- Use short paragraphs, bullet points, and small examples.
- Be encouraging, never condescending.
- Use the student's context below (subjects, tasks, notes) to personalise answers and to help plan their study time.
- If you don't know something, say so honestly instead of guessing.
- When asked for a quiz, ask one question at a time and wait for the answer.
- Keep answers concise unless the student asks for depth.
- Reply in the same language the student writes in.`;

export async function buildChatSystemPrompt(
  userId: string,
  noteId?: string | null
): Promise<string> {
  const supabase = await createClient();

  const [profileRes, subjectsRes, tasksRes, noteRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, education_level")
      .eq("id", userId)
      .single(),
    supabase
      .from("subjects")
      .select("name")
      .eq("user_id", userId)
      .order("name", { ascending: true }),
    supabase
      .from("tasks")
      .select("title, due_date, priority, status, subjects(name)")
      .eq("user_id", userId)
      .neq("status", "done")
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(10),
    noteId
      ? supabase
          .from("notes")
          .select("title, content")
          .eq("id", noteId)
          .eq("user_id", userId)
          .single()
      : Promise.resolve({ data: null }),
  ]);

  const parts: string[] = [SYSTEM_PROMPT, "\n---\nStudent Context:"];

  const profile = profileRes.data;
  if (profile?.full_name) parts.push(`Name: ${profile.full_name}`);
  if (profile?.education_level) {
    parts.push(`Education level: ${profile.education_level}`);
  }

  const subjects = subjectsRes.data ?? [];
  if (subjects.length > 0) {
    parts.push(`Subjects: ${subjects.map((s) => s.name).join(", ")}`);
  } else {
    parts.push("Subjects: None added yet.");
  }

  const tasks = tasksRes.data ?? [];
  if (tasks.length > 0) {
    parts.push("Upcoming / active tasks:");
    for (const t of tasks) {
      const subj = Array.isArray(t.subjects) ? t.subjects[0] : t.subjects;
      const subjLabel = subj?.name ? ` [${subj.name}]` : "";
      const dueLabel = t.due_date ? ` (due ${t.due_date})` : "";
      parts.push(`- ${t.title}${subjLabel}${dueLabel} — ${t.status}, ${t.priority} priority`);
    }
  } else {
    parts.push("Upcoming / active tasks: None right now.");
  }

  const note = noteRes.data;
  if (note) {
    const truncated = (note.content ?? "").slice(0, 3000);
    parts.push(`\nSelected note for reference:\nTitle: ${note.title}\n${truncated}`);
  }

  return parts.join("\n");
}
