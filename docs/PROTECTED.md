# Protected Contract — StudyMate AI

> Names only. **Never** write secret values into this file.
> Every item below must keep working throughout the renovation on branch `renovation`.

## 1. OpenRouter

| Item | Must stay the same | Found in code |
|------|--------------------|---------------|
| Endpoint | `https://openrouter.ai/api/v1/chat/completions` | `src/lib/openrouter.ts` (line 23) |
| Auth | `Authorization: Bearer ${process.env.OPENROUTER_API_KEY}`, server-side only, never `NEXT_PUBLIC_` | `src/lib/openrouter.ts` (line 27) |
| Headers | `HTTP-Referer` (`process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"`) and `X-Title: StudyMate AI` | `src/lib/openrouter.ts` (lines 29–30) |
| Model | Read from `process.env.OPENROUTER_MODEL`, never hard-coded | `src/lib/openrouter.ts` (line 13) |
| App route | `POST /api/chat` keeps accepting `{ sessionId?, message, noteId? }` | `src/app/api/chat/route.ts` |
| Behaviour | Same system prompt, same context building (subjects, tasks, optional note), history persisted in `chat_messages` | `src/lib/chat-context.ts`, `src/app/api/chat/route.ts` |
| Streaming | Already enabled via `callOpenRouterStream()` (SSE `ReadableStream`, `runtime = "nodejs"`); non-streaming `callOpenRouter()` kept in `src/lib/openrouter.ts` | `src/lib/openrouter.ts`, `src/app/api/chat/route.ts` |

## 2. Vercel

| Item | Must stay the same | Found in code |
|------|--------------------|---------------|
| Env var **names** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_SITE_URL` | Verified via search of `process.env.*` in `src/` |
| Project settings | Framework preset (Next.js), root directory, build/install commands, Node version unchanged | Default Next.js settings (no `vercel.json`) |
| Config files | `next.config.ts` (currently empty `{}`); minimal additive edits only. No `vercel.json` present. | `next.config.ts` |
| Live URL | Production domain unchanged; no hard-coded production domains in `src/` | Verified via URL scan of `src/` |
| New env vars | Ask user first; add for Production, Preview, and Development in Vercel → Settings → Environment Variables | — |

## 3. Supabase

| Item | Must stay the same | Found in code |
|------|--------------------|---------------|
| Tables / columns / RLS | Unchanged (`profiles`, `subjects`, `tasks`, `notes`, `chat_sessions`, `chat_messages`). Only `create index if not exists` may be added. | `supabase/schema.sql` |
| Auth | Email + password flow, middleware redirects (`/dashboard`, `/subjects`, `/tasks`, `/notes`, `/chat`, `/settings` → `/login`; `/login`, `/signup` → `/dashboard`), cookies via `@supabase/ssr` | `src/middleware.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts` |
| URL Configuration | Site URL and Redirect URLs unchanged on production | Supabase Dashboard |

## 4. Protected Routes

All existing routes must keep working without renaming:

- **Public pages:** `/`, `/login`, `/signup`
- **Protected pages:** `/dashboard`, `/subjects`, `/tasks`, `/notes`, `/chat`, `/settings`
- **API routes:**
  - `GET /api/health` (added in Stage 0)
  - `GET /api/dashboard`
  - `GET`, `POST /api/subjects`
  - `PATCH`, `DELETE /api/subjects/[id]`
  - `GET`, `POST /api/tasks`
  - `PATCH`, `DELETE /api/tasks/[id]`
  - `GET`, `POST /api/notes`
  - `PATCH`, `DELETE /api/notes/[id]`
  - `GET`, `POST /api/chat/sessions`
  - `GET`, `DELETE /api/chat/sessions/[id]`
  - `POST /api/chat`

## 5. Preview-Deployment Gotchas

1. **Env vars not enabled for Preview:** In Vercel → Settings → Environment Variables, tick **Preview** on every variable above, otherwise auth and chat fail on Preview URLs.
2. **Supabase Redirect URLs:** To test login on Preview URLs, add `https://*.vercel.app/**` (or your preview pattern) to Supabase → Authentication → URL Configuration → Redirect URLs. Remove or tighten it after Stage 6 merge.
3. **`NEXT_PUBLIC_SITE_URL` on previews:** Currently falls back to `http://localhost:3000` in `src/lib/openrouter.ts` if unset. On previews, ensure `NEXT_PUBLIC_SITE_URL` is configured or consider a `VERCEL_URL` fallback only if needed.
