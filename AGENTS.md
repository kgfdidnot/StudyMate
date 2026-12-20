# AGENTS.md — StudyMate AI

> Read this file completely before writing any code. It is the single source of truth for this project.
> The developer is a **beginner student**. Keep code simple, readable, well-commented, and explain every manual step they must do.

---

## 1. Project Summary

**StudyMate AI** is a beginner-friendly study companion web app. A student signs up, adds their subjects, tracks tasks and deadlines, writes notes, and chats with an AI tutor that knows their subjects, tasks and notes.

- **Goal:** a fully working, deployed MVP for a university assignment.
- **Target user:** school / college / university students who want one simple place to organise studying and get AI help.
- **Design principle:** *simple, clear, friendly.* A first-time user must understand the app in under 30 seconds.

### Assignment rule (non-negotiable)
A static frontend, UI prototype, or site with non-functional buttons **fails** the assignment. Every button, form and page must work end-to-end with the real database and the real AI API. **No mock data, no placeholder handlers, no `TODO` buttons.**

---

## 2. Assignment Requirements → Implementation Map

| # | Requirement | How StudyMate AI satisfies it |
|---|-------------|-------------------------------|
| 1 | **Frontend:** responsive, user-friendly UI with pages, forms, navigation, interactive components | Next.js + Tailwind. Landing, Login, Signup, Dashboard, Subjects, Tasks, Notes, AI Chat, Settings. Sidebar/bottom-nav, modals, forms, filters, toasts. Mobile-first. |
| 2 | **Backend:** server-side logic, APIs, authentication, frontend–backend integration | Next.js Route Handlers (`/app/api/*`) with Zod validation. Supabase Auth (email + password). Every API route checks the logged-in user. |
| 3 | **Database:** active DB with store / retrieve / update / manage | Supabase PostgreSQL. Full CRUD for subjects, tasks, notes. Chat history persisted. Row Level Security on all tables. |
| 4 | **AI Chatbot via OpenRouter** with intelligent, context-aware replies | `/api/chat` calls OpenRouter. Context = user's subjects + upcoming tasks + (optional) selected note + recent chat history. |
| 5 | **Hosting & Deployment:** frontend, backend, DB, chatbot all online | Vercel (frontend + API) + Supabase (DB + Auth) + OpenRouter (AI). Public live URL. |

### Final deliverables checklist
- [ ] Live website URL (Vercel)
- [ ] GitHub repository (public, clean commits, no secrets)
- [ ] Project documentation (`README.md` — see Section 14)
- [ ] Working OpenRouter chatbot on the live site

---

## 3. Rules for the AI Agent

1. **Work in phases** (Section 12). After each phase, stop, summarise what was done, and tell the student exactly how to test it before continuing.
2. **Never fake functionality.** If something can't be completed, say so clearly instead of stubbing it.
3. **Tell the student about manual steps** you cannot do yourself (creating Supabase project, running SQL, getting OpenRouter key, adding Vercel env vars). Give click-by-click instructions.
4. **Never commit secrets.** `.env.local` must be in `.gitignore`. Provide `.env.example` with empty values.
5. **`OPENROUTER_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are server-only.** Never prefix them with `NEXT_PUBLIC_` and never import them in client components.
6. **Validate all input** on the server with Zod. Return proper HTTP status codes and friendly JSON errors `{ error: "message" }`.
7. **Always scope queries to the logged-in user.** Rely on RLS *and* check `auth.getUser()` in every route.
8. **Handle loading, empty and error states** on every screen (skeletons, friendly empty messages with a call-to-action button, toasts for errors).
9. **Keep it simple.** Prefer fewer, clearer files over clever abstractions. Add short comments explaining *why*.
10. **Use TypeScript**, strict mode. No `any` unless unavoidable.
11. **Run `npm run build` and `npm run lint`** before declaring a phase done. Fix all errors.
12. Use the latest stable versions of dependencies. Do not add libraries that aren't needed.

---

## 4. Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js (App Router) + TypeScript** | Frontend and backend in one repo; one-click deploy on Vercel |
| Styling | **Tailwind CSS** + `lucide-react` icons | Fast, responsive, consistent |
| Auth | **Supabase Auth** (email + password) with `@supabase/ssr` | Simple, secure, free tier |
| Database | **Supabase PostgreSQL** with Row Level Security | Real persistent DB |
| Validation | **Zod** | Type-safe request validation |
| AI | **OpenRouter API** (`/api/v1/chat/completions`) | Required by assignment |
| Markdown rendering | `react-markdown` | Nicely formatted AI answers |
| Toasts | `sonner` (or similar) | Simple user feedback |
| Hosting | **Vercel** (app + API), **Supabase** (DB + Auth) | Free, public URL |
| Source control | **GitHub** | Required deliverable |

---

## 5. Architecture

```
┌──────────────────────────────┐
│  Browser (React / Tailwind)  │
│  Pages, forms, chat UI       │
└──────────────┬───────────────┘
               │ fetch() JSON
┌──────────────▼───────────────┐         ┌───────────────────────┐
│  Next.js Route Handlers      │ ──────► │  OpenRouter API       │
│  /api/subjects /api/tasks    │  HTTPS  │  (LLM chat completion)│
│  /api/notes /api/chat ...    │         └───────────────────────┘
│  Zod validation + auth check │
└──────────────┬───────────────┘
               │ supabase-js (user session / RLS)
┌──────────────▼───────────────┐
│  Supabase                    │
│  Auth + PostgreSQL (RLS)     │
└──────────────────────────────┘
```

**Chat request flow:**
1. User sends a message in `/chat`.
2. `POST /api/chat` verifies the session, loads the last ~10 messages of that conversation, and builds a **context block** (subjects, upcoming tasks, optional note).
3. Server calls OpenRouter with `system prompt + context + history + new message`.
4. Server saves the user message and the AI reply to `chat_messages`.
5. Reply is returned and rendered as Markdown. Refreshing the page keeps the history.

---

## 6. Folder Structure

```
studymate-ai/
├── AGENTS.md
├── README.md
├── .env.example
├── .gitignore
├── supabase/
│   └── schema.sql                 # full DB schema + RLS (student runs this in Supabase SQL editor)
├── src/
│   ├── middleware.ts              # refresh session, protect /dashboard etc.
│   ├── app/
│   │   ├── page.tsx               # landing page
│   │   ├── (auth)/login/page.tsx
│   │   ├── (auth)/signup/page.tsx
│   │   ├── (app)/layout.tsx       # sidebar + topbar (protected)
│   │   ├── (app)/dashboard/page.tsx
│   │   ├── (app)/subjects/page.tsx
│   │   ├── (app)/tasks/page.tsx
│   │   ├── (app)/notes/page.tsx
│   │   ├── (app)/chat/page.tsx
│   │   ├── (app)/settings/page.tsx
│   │   └── api/
│   │       ├── subjects/route.ts          (GET, POST)
│   │       ├── subjects/[id]/route.ts     (PATCH, DELETE)
│   │       ├── tasks/route.ts
│   │       ├── tasks/[id]/route.ts
│   │       ├── notes/route.ts
│   │       ├── notes/[id]/route.ts
│   │       ├── dashboard/route.ts         (GET stats)
│   │       ├── chat/route.ts              (POST message → OpenRouter)
│   │       ├── chat/sessions/route.ts     (GET, POST)
│   │       └── chat/sessions/[id]/route.ts(GET messages, DELETE)
│   ├── components/                # Sidebar, Modal, SubjectForm, TaskCard, NoteEditor, ChatWindow, EmptyState, ...
│   └── lib/
│       ├── supabase/client.ts     # browser client
│       ├── supabase/server.ts     # server client (cookies)
│       ├── openrouter.ts          # callOpenRouter()
│       ├── chat-context.ts        # buildContext(userId)
│       └── validators.ts          # Zod schemas
```

---

## 7. Database Schema (PostgreSQL / Supabase)

Save as `supabase/schema.sql`. The student pastes it into **Supabase → SQL Editor → Run**.

```sql
-- PROFILES (one row per user, auto-created on signup)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  education_level text,
  created_at timestamptz not null default now()
);

-- SUBJECTS
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  description text,
  color text not null default '#6366f1',
  created_at timestamptz not null default now()
);

-- TASKS
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  description text,
  due_date date,
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NOTES
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- CHAT SESSIONS
create table public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now()
);

-- CHAT MESSAGES
create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index on public.tasks (user_id, due_date);
create index on public.notes (user_id, subject_id);
create index on public.chat_messages (session_id, created_at);

-- ROW LEVEL SECURITY: users can only touch their own rows
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array['subjects','tasks','notes','chat_sessions','chat_messages'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- AUTO-CREATE PROFILE ON SIGNUP
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

---

## 8. Authentication

- Supabase Auth, **email + password** (signup, login, logout).
- Signup collects: full name, email, password (min 8 chars).
- `middleware.ts` refreshes the session and redirects:
  - Logged-out user visiting `/dashboard`, `/subjects`, `/tasks`, `/notes`, `/chat`, `/settings` → `/login`
  - Logged-in user visiting `/login` or `/signup` → `/dashboard`
- Every API route starts with:
  ```ts
  const supabase = await createClient();            // server client with cookies
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  ```
- Friendly auth errors ("Wrong email or password", "This email is already registered").

---

## 9. API Routes

All routes return JSON, require auth, validate with Zod.

| Method | Route | Purpose |
|--------|-------|---------|
| GET / POST | `/api/subjects` | List / create subject |
| PATCH / DELETE | `/api/subjects/[id]` | Update / delete subject |
| GET / POST | `/api/tasks` | List (filters: `status`, `subject_id`) / create task |
| PATCH / DELETE | `/api/tasks/[id]` | Update (incl. status toggle) / delete task |
| GET / POST | `/api/notes` | List (filter: `subject_id`, search `q`) / create note |
| PATCH / DELETE | `/api/notes/[id]` | Update / delete note |
| GET | `/api/dashboard` | Stats: subject count, tasks by status, due this week, recent notes |
| GET / POST | `/api/chat/sessions` | List sessions / create session |
| GET / DELETE | `/api/chat/sessions/[id]` | Get messages / delete session |
| POST | `/api/chat` | Send message → OpenRouter → save → return reply |

---

## 10. Frontend Pages & Features

### Landing page `/`
Hero with tagline ("Study smarter with your own AI tutor"), 3 feature cards, "Get Started" and "Log in" buttons.

### Dashboard `/dashboard`
- Greeting ("Good morning, Ayesha 👋")
- Stat cards: Subjects, Tasks to do, Due this week, Notes
- "Upcoming deadlines" list (real data)
- "Quick actions": Add task, Add note, Ask AI
- First-time user sees a short **getting-started checklist** (Add a subject → Add a task → Write a note → Ask the AI)

### Subjects `/subjects`
Card grid with colour tag. Add / edit / delete (confirm dialog). Shows task and note counts.

### Tasks `/tasks`
List with title, subject chip, due date, priority badge. Add / edit / delete. Checkbox to mark done. Filters: status, subject. Overdue tasks highlighted.

### Notes `/notes`
Two-pane layout (list + editor; stacked on mobile). Create / edit / delete, search box, filter by subject. Save button with "Saved ✓" feedback.

### AI Chat `/chat`
- Left: session list ("New chat" button, delete)
- Main: message bubbles, Markdown rendering, typing indicator, auto-scroll
- **Suggested prompt chips** for beginners: "Explain this topic simply", "Make a study plan for my tasks", "Quiz me on my notes", "What should I study today?"
- Optional dropdown: "Use a note as context"
- Graceful error message if the AI fails, with a Retry button

### Settings `/settings`
Edit name and education level; logout button.

### Layout
- Desktop: left sidebar. Mobile: bottom navigation bar or hamburger menu.
- Consistent topbar with user avatar/initials.

---

## 11. AI Chatbot Specification (OpenRouter)

### Environment
```
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=...      # pick a model from https://openrouter.ai/models (a free ":free" model is fine for the demo)
NEXT_PUBLIC_SITE_URL=...  # used for the HTTP-Referer header
```
> Free models change and can be rate-limited. Check the OpenRouter models page for a currently available model, keep the model name in an env variable (never hard-code it), and handle `429` / `5xx` errors gracefully.

### Server helper (`src/lib/openrouter.ts`)
```ts
export async function callOpenRouter(messages: { role: string; content: string }[]) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
      "X-Title": "StudyMate AI",
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL,
      messages,
      temperature: 0.6,
      max_tokens: 800,
    }),
  });
  if (!res.ok) throw new Error(`OpenRouter error ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
```

### System prompt
```
You are StudyMate AI, a friendly, patient study tutor for students.
- Explain concepts in simple language first, then add detail if asked.
- Use short paragraphs, bullet points, and small examples.
- Be encouraging, never condescending.
- Use the student's context below (subjects, tasks, notes) to personalise answers
  and to help plan their study time.
- If you don't know something, say so honestly instead of guessing.
- When asked for a quiz, ask one question at a time and wait for the answer.
- Keep answers concise unless the student asks for depth.
- Reply in the same language the student writes in.
```

### Context building (`chat-context.ts`)
Before each call, fetch for the current user and append to the system message:
- Student name and education level
- Subject names
- Up to 10 nearest upcoming/overdue tasks (title, subject, due date, status)
- Content of the selected note (truncate to ~3000 characters)

### Message assembly
`[system prompt + context] + [last 10 messages of this session] + [new user message]`

### Persistence & UX
- Create a session on first message; title = first 40 characters of the first message.
- Save both the user message and the assistant reply in `chat_messages`.
- Loading indicator while waiting. Disable send button while in flight.
- On error: show a friendly message ("The AI is busy right now. Please try again.") and do not lose the user's text.

### Stretch (only after everything else works)
Streaming responses, "Summarize this note" and "Generate quiz from this note" buttons on the Notes page.

---

## 12. Build Phases (follow in order)

**Phase 0 — Setup**
Create Next.js + TypeScript + Tailwind project, install deps, `.gitignore`, `.env.example`, init Git. Tell the student how to create the Supabase project, run `schema.sql`, and get the OpenRouter key.

**Phase 1 — Auth**
Supabase clients, middleware, signup / login / logout pages, protected layout.
✅ *Test:* sign up, log in, log out, protected pages redirect.

**Phase 2 — Subjects, Tasks, Notes (CRUD)**
API routes + pages + forms + validation + toasts + empty states.
✅ *Test:* create, edit, delete each item; refresh page; data persists; check rows in Supabase Table Editor; a second user can't see the first user's data.

**Phase 3 — Dashboard**
Stats endpoint, cards, upcoming deadlines, getting-started checklist.

**Phase 4 — AI Chatbot**
OpenRouter helper, context builder, `/api/chat`, sessions, chat UI, suggested prompts, error handling.
✅ *Test:* ask "What should I study today?" and confirm the answer references the student's own tasks; refresh and confirm history remains.

**Phase 5 — Polish & Responsiveness**
Mobile layout, loading skeletons, accessibility (labels, focus states, contrast), consistent colours, favicon, page titles.

**Phase 6 — Deploy**
See Section 13.

**Phase 7 — Documentation**
`README.md` (Section 14), screenshots, final end-to-end test on the **live** URL.

---

## 13. Deployment Guide

1. **GitHub:** create a repository, push the code (confirm `.env.local` is NOT committed).
2. **Supabase:** project already created in Phase 0. Copy *Project URL* and *anon key* from Settings → API.
3. **Vercel:** Import the GitHub repo → add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL`
   - `NEXT_PUBLIC_SITE_URL` (the Vercel URL)
4. Deploy and note the live URL.
5. **Supabase → Authentication → URL Configuration:** set *Site URL* to the Vercel URL and add `https://<your-app>.vercel.app/**` to *Redirect URLs*. (Forgetting this is the most common reason auth breaks in production.)
6. For an easy demo, the student may turn off "Confirm email" in Supabase Auth settings; otherwise email confirmation must work.
7. Re-test everything on the live URL: signup, CRUD, chat, refresh persistence, mobile view.

---

## 14. Documentation (`README.md`) must contain

1. Project name, one-line description, **live URL**, GitHub link
2. Problem statement and target users
3. Features list
4. Tech stack table
5. Architecture diagram (copy from Section 5) and short explanation
6. Database schema overview (tables and relationships)
7. AI chatbot explanation: OpenRouter usage, how context is built
8. API routes table
9. Local setup instructions (clone, install, env vars, run schema, `npm run dev`)
10. Deployment steps
11. Screenshots (dashboard, tasks, notes, chat — desktop and mobile)
12. How AI tools were used during development
13. Future improvements (e.g., streaming, file upload, flashcards, study timer)

---

## 15. UX Guidelines (beginner-friendly)

- Plain, friendly language; no jargon. Buttons say what they do ("Add task", not "Submit").
- Every empty page explains what the page is for and has one clear button to get started.
- Show success and error feedback after every action (toast).
- Confirm before deleting.
- Forms: labels above inputs, inline validation messages, disabled button while saving.
- Calm palette (indigo / soft neutrals), rounded cards, generous spacing, readable font sizes (min 16px body).
- Works on 360px-wide phones up to desktop. Tap targets at least 44px.
- Keyboard accessible, visible focus rings, alt text and aria-labels on icon buttons.

---

## 16. End-to-End Test Checklist (run on the LIVE site)

- [ ] Landing page loads on mobile and desktop
- [ ] Signup creates a user (visible in Supabase Auth) and a profile row
- [ ] Login / logout work; protected pages redirect when logged out
- [ ] Subject: create, edit, delete
- [ ] Task: create, edit, mark done, filter, delete
- [ ] Note: create, edit, search, delete
- [ ] Dashboard numbers match the actual data
- [ ] Data is still there after refresh and after logging out/in
- [ ] A second account cannot see the first account's data (RLS)
- [ ] Chat: new session, send message, get an AI reply
- [ ] AI answer uses the student's real subjects / tasks (context-aware)
- [ ] Chat history persists after refresh
- [ ] AI failure shows a friendly error, app doesn't crash
- [ ] No API keys visible in browser DevTools / Network / page source
- [ ] No console errors on main flows
- [ ] `npm run build` passes locally and on Vercel

---

## 17. Definition of Done

The project is finished only when **all** are true:
- Every item in Section 16 passes on the live URL
- GitHub repo is public with meaningful commit history and no secrets
- `README.md` is complete with live URL and screenshots
- The chatbot works on the live site using OpenRouter
- No placeholder buttons, fake data, or "coming soon" features visible in the main flow

---

## 18. Master Prompt (give this to the AI tool together with this file)

```
Build StudyMate AI according to all the requirements of my given assignment (see AGENTS.md).
Develop a responsive frontend with dashboard, navigation, forms, and interactive components.
Implement a functional backend with APIs, Supabase authentication, and PostgreSQL database operations (CRUD).
Integrate a working AI chatbot using the OpenRouter API that provides intelligent, context-aware student assistance.
Deploy the complete application online with a live URL, GitHub source code, and project documentation, ensuring every feature works end-to-end.

Start with Phase 0 from AGENTS.md. After each phase, stop and tell me how to test it before moving on.
```
