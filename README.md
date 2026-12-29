# StudyMate AI

A beginner-friendly study companion web app where students can organise subjects, track tasks and deadlines, write notes, and chat with a context-aware AI tutor powered by OpenRouter.

- **Live URL:** *(add your Vercel URL after deploying)*
- **GitHub Repository:** `https://github.com/kgfdidnot/StudyMate`

---

## Problem Statement & Target Users

Students often juggle multiple tools for courses, assignment deadlines, notes, and AI homework help. **StudyMate AI** brings everything into one calm, simple workspace built for school, college, and university students.

## Features

- **Authentication:** Email & password signup, login, logout, password reset (`/reset-password`), and protected routes via Supabase Auth.
- **Dashboard:** Greeting, real-time stat cards (Subjects, Tasks to do, Due this week, Notes), upcoming deadlines, quick actions, and a getting-started checklist.
- **Subjects:** Colour-coded subject cards with full CRUD and task/note counts.
- **Tasks:** Track assignments with subject tags, due dates, priority badges, overdue highlighting, completion checkboxes, and status/subject filters.
- **Notes:** Two-pane list and editor with search, subject filtering, and save feedback.
- **AI Study Tutor (OpenRouter):** Context-aware chatbot with streaming SSE replies, persistent conversation history, Markdown rendering, suggested prompt chips, and optional note attachment.
- **Multi-Theme System:** 5 accent themes (**Emerald** default, **Slate**, **Blue**, **Teal**, **Violet**) × **Day / Night / System** mode (10 looks), stored locally in the browser with zero flash on load.
- **Settings:** Appearance picker (accent colour + colour mode) and profile editing (name, education level).

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + CSS variable tokens + `lucide-react` |
| Auth & Database | Supabase Auth + PostgreSQL (with Row Level Security) |
| Validation | Zod |
| AI | OpenRouter API (`/api/v1/chat/completions`, streaming SSE) |
| Theme & UI | `next-themes`, `ThemePicker`, `react-markdown`, `sonner` |
| Hosting | Vercel |

## Architecture

```
┌──────────────────────────────┐
│  Browser (React / Tailwind)  │
│  Pages, forms, chat UI       │
└──────────────┬───────────────┘
               │ fetch() JSON / SSE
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

Optional additive performance indexes are provided in [`supabase/indexes.sql`](supabase/indexes.sql) (safe `create index if not exists` statements).

## Multi-Theme System

- **Accent colour:** Managed by `AccentProvider` / `useAccent()` in `src/components/ThemeProvider.tsx`, stored in `localStorage` under `studymate-accent` and applied as `data-accent` on `<html>`.
- **No flash on load:** An inline script in `src/app/layout.tsx` sets `data-accent` before first paint.
- **Colour mode:** Managed by `next-themes` (`light`, `dark`, `system`).
- **Picker:** `src/components/ThemePicker.tsx` provides an accessible `radiogroup` with arrow-key navigation and 5 swatches (`emerald`, `slate`, `blue`, `teal`, `violet`). Available on `/login`, `/signup`, `/settings`, and the top bar palette popover.

## AI Chatbot (OpenRouter)

- Server-only helper in `src/lib/openrouter.ts` calls `https://openrouter.ai/api/v1/chat/completions`.
- Before each request, `src/lib/chat-context.ts` builds a context block with the student's name, education level, subjects, up to 10 upcoming tasks, and an optional attached note (truncated to 3,000 characters).
- Replies stream via Server-Sent Events (`callOpenRouterStream`) with a non-streaming helper kept in `src/lib/openrouter.ts`. Both user messages and assistant replies are saved to PostgreSQL.

## API Routes

| Method | Route | Purpose |
|--------|-------|---------|
| `GET` | `/api/health` | Boolean health check (no secrets exposed, no OpenRouter call) |
| `GET` / `POST` | `/api/subjects` | List / create subject |
| `PATCH` / `DELETE` | `/api/subjects/[id]` | Update / delete subject |
| `GET` / `POST` | `/api/tasks` | List (filters: `status`, `subject_id`) / create task |
| `PATCH` / `DELETE` | `/api/tasks/[id]` | Update / delete task |
| `GET` / `POST` | `/api/notes` | List (filters: `subject_id`, `q`) / create note |
| `PATCH` / `DELETE` | `/api/notes/[id]` | Update / delete note |
| `GET` | `/api/dashboard` | Dashboard stats and upcoming deadlines |
| `GET` / `POST` | `/api/chat/sessions` | List / create chat sessions |
| `GET` / `DELETE` | `/api/chat/sessions/[id]` | Get messages / delete session |
| `POST` | `/api/chat` | Stream message to OpenRouter and save reply |

## Link Guard (Verification Script)

Run against any local, preview, or live URL:

```bash
node scripts/check-links.mjs http://127.0.0.1:3000
node scripts/check-links.mjs https://<your-preview-or-live-url>
```

Checks public pages (`/`, `/login`, `/signup`), protected page redirects, `/api/health` (`ok: true`), and external links on `/`.

## Performance Notes

- Dashboard stats run in parallel via `Promise.all` with `head: true` count queries (fixing the previous `limit(5)` notes count).
- Notes list endpoint omits full note `content` until a note is opened.
- `react-markdown` is lazy-loaded via `next/dynamic` on `/chat`.
- All API routes emit `Server-Timing` and `Cache-Control: private, no-store`.
- Baseline & Protected Contract docs are kept in [`docs/BASELINE.md`](docs/BASELINE.md) and [`docs/PROTECTED.md`](docs/PROTECTED.md).

## Local Setup

1. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your values (never commit `.env` or `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `OPENROUTER_API_KEY` *(server-only)*
   - `OPENROUTER_MODEL` *(server-only)*
   - `NEXT_PUBLIC_SITE_URL`
3. In your Supabase dashboard, open **SQL Editor**, paste `supabase/schema.sql`, and click **Run**. Optionally run `supabase/indexes.sql` for faster queries.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Deployment (Vercel + Supabase)

1. Push your code to GitHub (confirm `.env` and `.env.local` are **not** committed).
2. Import the repository in **Vercel** and add the 5 environment variables above (tick **Production**, **Preview**, and **Development**).
3. Deploy and copy your live Vercel URL.
4. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your Vercel URL and add `https://<your-app>.vercel.app/**` to **Redirect URLs** (this also enables the `/reset-password` Forgot Password link).
5. Run `node scripts/check-links.mjs https://<your-app>.vercel.app` and test signup, CRUD, and AI chat on the live URL.

## Future Improvements

- "Summarize note" and "Generate quiz" quick buttons inside the Notes page
- Flashcards and a built-in Pomodoro study timer
- File / PDF upload for note context
