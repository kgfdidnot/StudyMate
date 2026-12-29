-- Additive performance indexes for StudyMate AI (Stage 1)
-- Safe to run multiple times. Does NOT alter or drop any table, column, or RLS policy.
-- Run in Supabase Dashboard -> SQL Editor -> Run.

create index if not exists idx_subjects_user_id on public.subjects (user_id);
create index if not exists idx_tasks_user_due on public.tasks (user_id, due_date);
create index if not exists idx_tasks_user_status on public.tasks (user_id, status);
create index if not exists idx_tasks_subject_id on public.tasks (subject_id);
create index if not exists idx_notes_user_subject on public.notes (user_id, subject_id);
create index if not exists idx_notes_user_updated on public.notes (user_id, updated_at desc);
create index if not exists idx_chat_sessions_user_id on public.chat_sessions (user_id);
create index if not exists idx_chat_messages_session_created on public.chat_messages (session_id, created_at);
