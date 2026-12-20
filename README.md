# StudyMate AI

A beginner-friendly study companion web app where students can organise subjects, track tasks and deadlines, write notes, and chat with a context-aware AI tutor powered by OpenRouter.

- **Live URL:** *(add your Vercel URL after deploying)*
- **GitHub Repository:** *(add your public GitHub link)*

---

## Problem Statement & Target Users

Students often juggle multiple tools for courses, assignment deadlines, notes, and AI homework help. **StudyMate AI** brings everything into one calm, simple workspace built for school, college, and university students.

## Features

- **Authentication:** Email & password signup, login, logout, and protected routes via Supabase Auth.
- **Dashboard:** Greeting, real-time stat cards (Subjects, Tasks to do, Due this week, Notes), upcoming deadlines, quick actions, and a getting-started checklist.
- **Subjects:** Colour-coded subject cards with full CRUD and task/note counts.
- **Tasks:** Track assignments with subject tags, due dates, priority badges, overdue highlighting, completion checkboxes, and status/subject filters.
- **Notes:** Two-pane list and editor with search, subject filtering, and save feedback.
- **AI Study Tutor (OpenRouter):** Context-aware chatbot with persistent conversation history, Markdown rendering, suggested prompt chips, and optional note attachment.
- **Settings:** Edit profile name and education level.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + `lucide-react` |
| Auth & Database | Supabase Auth + PostgreSQL (with Row Level Security) |
| Validation | Zod |
| AI | OpenRouter API (`/api/v1/chat/completions`) |
| Markdown & Toasts | `react-markdown`, `sonner` |
| Hosting | Vercel |

## Architecture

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

## Database Schema Overview

Defined in [`supabase/schema.sql`](supabase/schema.sql). Every table has **Row Level Security (RLS)** enabled so users can only access their own rows.

- `profiles` — user full name and education level (auto-created on signup via trigger)
- `subjects` — user courses with name, description, and colour
- `tasks` — assignments linked to optional subjects, with due date, priority, and status
- `notes` — study notes linked to optional subjects
- `chat_sessions` — AI chat conversations
- `chat_messages` — persisted user & assistant messages per session

## AI Chatbot (OpenRouter)

- Server-only helper in `src/lib/openrouter.ts` calls `https://openrouter.ai/api/v1/chat/completions`.
- Before each request, `src/lib/chat-context.ts` builds a context block with the student's name, education level, subjects, up to 10 upcoming tasks, and an optional attached note (truncated to 3,000 characters).
- The last 10 messages of the session are included for continuity, and both the user message and AI reply are saved to PostgreSQL.

## API Routes

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` / `POST` | `/api/subjects` | List / create subject |
| `PATCH` / `DELETE` | `/api/subjects/[id]` | Update / delete subject |
| `GET` / `POST` | `/api/tasks` | List (filters: `status`, `subject_id`) / create task |
| `PATCH` / `DELETE` | `/api/tasks/[id]` | Update / delete task |
| `GET` / `POST` | `/api/notes` | List (filters: `subject_id`, `q`) / create note |
| `PATCH` / `DELETE` | `/api/notes/[id]` | Update / delete note |
| `GET` | `/api/dashboard` | Dashboard stats and upcoming deadlines |
| `GET` / `POST` | `/api/chat/sessions` | List / create chat sessions |
| `GET` / `DELETE` | `/api/chat/sessions/[id]` | Get messages / delete session |
| `POST` | `/api/chat` | Send message to OpenRouter and save reply |

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your values:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
   OPENROUTER_API_KEY=your_openrouter_api_key
   OPENROUTER_MODEL=nvidia/nemotron-3.5-super-vl:free
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. In your Supabase dashboard, open **SQL Editor**, paste `supabase/schema.sql`, and click **Run**.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Deployment (Vercel + Supabase)

1. Push your code to a public GitHub repository (confirm `.env` and `.env.local` are **not** committed).
2. Import the repository in **Vercel** and add the same 5 environment variables (set `NEXT_PUBLIC_SITE_URL` to your live Vercel URL).
3. Deploy and copy your live Vercel URL.
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your Vercel URL and add `https://<your-app>.vercel.app/**` to **Redirect URLs**.
5. Re-test signup, CRUD, AI chat, and mobile view on the live URL.

## Future Improvements

- Streaming AI responses for faster perceived speed
- "Summarize note" and "Generate quiz" quick buttons inside the Notes page
- Flashcards and a built-in Pomodoro study timer
- File / PDF upload for note context
