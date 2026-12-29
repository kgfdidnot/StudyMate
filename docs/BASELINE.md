# Baseline Inventory — StudyMate AI (Stage 0)

- **Branch:** `renovation`
- **Restore tag:** `pre-renovation` (points to `main` commit `261c11f`)
- **Date recorded:** 2026-12-29

## 1. Framework & Library Versions (`package.json`)

| Package | Version | Type |
|---------|---------|------|
| `next` | `^15.3.3` | dependency |
| `react` | `^19.1.0` | dependency |
| `react-dom` | `^19.1.0` | dependency |
| `@supabase/ssr` | `^0.6.1` | dependency |
| `@supabase/supabase-js` | `^2.49.4` | dependency |
| `lucide-react` | `^0.511.0` | dependency |
| `next-themes` | `^0.4.6` | dependency |
| `react-markdown` | `^10.1.0` | dependency |
| `sonner` | `^2.0.3` | dependency |
| `zod` | `^3.25.0` | dependency |
| `tailwindcss` | `^4` | devDependency |
| `@tailwindcss/postcss` | `^4` | devDependency |
| `typescript` | `^5` | devDependency |
| `eslint` | `^9` | devDependency |
| `eslint-config-next` | `^15.3.3` | devDependency |

## 2. Routes & API Routes

### Pages
- `/` — `src/app/page.tsx` (public landing page)
- `/login` — `src/app/(auth)/login/page.tsx` (auth page)
- `/signup` — `src/app/(auth)/signup/page.tsx` (auth page)
- `/dashboard` — `src/app/(app)/dashboard/page.tsx` (protected, has `loading.tsx`)
- `/subjects` — `src/app/(app)/subjects/page.tsx` (protected, has `loading.tsx`)
- `/tasks` — `src/app/(app)/tasks/page.tsx` (protected, has `loading.tsx`)
- `/notes` — `src/app/(app)/notes/page.tsx` (protected, has `loading.tsx`)
- `/chat` — `src/app/(app)/chat/page.tsx` (protected, has `loading.tsx`)
- `/settings` — `src/app/(app)/settings/page.tsx` (protected)

### API Routes
- `GET /api/health` — `src/app/api/health/route.ts` *(added in Stage 0)*
- `GET /api/dashboard` — `src/app/api/dashboard/route.ts`
- `GET`, `POST /api/subjects` — `src/app/api/subjects/route.ts`
- `PATCH`, `DELETE /api/subjects/[id]` — `src/app/api/subjects/[id]/route.ts`
- `GET`, `POST /api/tasks` — `src/app/api/tasks/route.ts`
- `PATCH`, `DELETE /api/tasks/[id]` — `src/app/api/tasks/[id]/route.ts`
- `GET`, `POST /api/notes` — `src/app/api/notes/route.ts`
- `PATCH`, `DELETE /api/notes/[id]` — `src/app/api/notes/[id]/route.ts`
- `GET`, `POST /api/chat/sessions` — `src/app/api/chat/sessions/route.ts`
- `GET`, `DELETE /api/chat/sessions/[id]` — `src/app/api/chat/sessions/[id]/route.ts`
- `POST /api/chat` — `src/app/api/chat/route.ts`

## 3. Environment Variables Used (`process.env.*` names only)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `OPENROUTER_API_KEY` *(server-only)*
- `OPENROUTER_MODEL` *(server-only)*
- `NEXT_PUBLIC_SITE_URL`

## 4. OpenRouter Call Location

- Helper: `src/lib/openrouter.ts`
  - Endpoint: `https://openrouter.ai/api/v1/chat/completions`
  - Timeout: `25000ms` (`AbortController`)
  - Streaming: `callOpenRouterStream()` (1 retry on `429` or `5xx`)
  - Non-streaming fallback helper: `callOpenRouter()`
- Route handler: `src/app/api/chat/route.ts` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`, SSE `ReadableStream`)
- Context builder: `src/lib/chat-context.ts`

## 5. Config Files

### `next.config.ts`
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

export default nextConfig;
```

### `vercel.json`
Not present.

## 6. Build & Timing Results

### Build (`npm run lint && npx tsc --noEmit && npm run build`)
- **Result:** PASS (exit code 0, Next.js 15.5.31, compiled in 18.7s)
- **Shared First Load JS:** 103 kB
- **Middleware:** 95.8 kB

| Route | Type | Size | First Load JS |
|-------|------|------|---------------|
| `/` | Static | 2.82 kB | 109 kB |
| `/_not-found` | Static | 991 B | 104 kB |
| `/login` | Static | 3.69 kB | 190 kB |
| `/signup` | Static | 3.86 kB | 190 kB |
| `/dashboard` | Dynamic | 162 B | 106 kB |
| `/subjects` | Dynamic | 17.3 kB | 130 kB |
| `/tasks` | Dynamic | 4.79 kB | 117 kB |
| `/notes` | Dynamic | 4.08 kB | 116 kB |
| `/chat` | Dynamic | 5.84 kB | 118 kB |
| `/settings` | Dynamic | 1.9 kB | 184 kB |
| `/api/*` | Dynamic | 161 B | 103 kB |

### Link Guard Baseline (`node scripts/check-links.mjs http://127.0.0.1:3010`)

| Check | Status | Time | Detail |
|-------|--------|------|--------|
| `PUBLIC /` | PASS | 79ms | HTTP 200 |
| `PUBLIC /login` | PASS | 87ms | HTTP 200 |
| `PUBLIC /signup` | PASS | 18ms | HTTP 200 |
| `PROTECTED /dashboard` | PASS | 5ms | HTTP 307 -> `/login` |
| `PROTECTED /subjects` | PASS | 5ms | HTTP 307 -> `/login` |
| `PROTECTED /tasks` | PASS | 4ms | HTTP 307 -> `/login` |
| `PROTECTED /notes` | PASS | 3ms | HTTP 307 -> `/login` |
| `PROTECTED /chat` | PASS | 3ms | HTTP 307 -> `/login` |
| `PROTECTED /settings` | PASS | 4ms | HTTP 307 -> `/login` |
| `API /api/health` | PASS | 15ms | HTTP 200 `{"ok":true,"supabaseConfigured":true,"openrouterKeyPresent":true,"modelConfigured":true}` |
| `EXTERNAL links (/)` | PASS | 0ms | 0 external `<a href>` links found |

**Summary:** 11/11 passed, 0 failed.

> Note: Authenticated page load times (after login) and first chatbot reply time on the live Vercel URL were not measured automatically because no test credentials or live Vercel URL are configured in the repo. Record those manually when testing the live/preview URL.
