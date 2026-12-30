# SPEED-FIX.md — Fix slow clicks and slow navigation in StudyMate AI

> Give this file to the coding agent together with `AGENTS.md` (and `AGENTS2.md` if it exists).
> This file has one job: **make every click feel instant.** The developer is a beginner, so explain findings in simple language.

---

## 1. The Problem

When the user clicks a **sidebar tab** (Dashboard, Subjects, Tasks, Notes, AI Chat) or a **button such as "New note"**, the app reacts **with a noticeable delay**. The screen seems frozen for a moment, then the page or editor opens. The chatbot reply also feels slow.

**Goal: every click gives visible feedback in under ~100 ms, and pages open quickly without the screen feeling stuck.**

### Targets (measure before and after)
| Action | Target |
|--------|--------|
| Click a sidebar tab → visible feedback (active tab + top progress bar) | under 100 ms |
| Open a tab that was visited before (cached) | content visible under 300 ms |
| Open a tab for the first time | skeleton under 150 ms, real content under ~1 s |
| Click "New note" (or any "Add" button) → editor/modal visible | under 100 ms |
| Save / create / delete / mark-done → UI updated | instantly (optimistic), server confirms in the background |
| Chatbot: first words of the answer | under ~2 s (streaming) |
| INP (Interaction to Next Paint, in Lighthouse/Chrome DevTools) | under 200 ms |

---

## 2. Rules (do not break)

1. **Do NOT change** the UI design, layout, colours, themes, features, database tables/columns, authentication flow, or chatbot behaviour.
2. **Protected integrations:** the OpenRouter call (`https://openrouter.ai/api/v1/chat/completions`, key from `OPENROUTER_API_KEY`, model from `OPENROUTER_MODEL`, same headers), the `POST /api/chat` contract, all Vercel env var **names**, Supabase URL/Auth settings, and every existing route and API path must keep working. If `docs/PROTECTED.md` exists, follow it.
3. **Work on a branch**, never on `main`: use the existing `renovation` branch if it exists, otherwise create `speed-fix` (`git checkout -b speed-fix`, after `git tag pre-speedfix`). Push it so Vercel builds a **Preview URL**. Test there.
4. **Measure first, change second.** Never guess. Every fix must be backed by a number from Phase A.
5. **Never print or commit secret values.** No destructive commands (`git push --force`, DB reset/drop, deleting env vars).
6. Allowed additions: DB indexes (`create index if not exists`), loading skeletons/progress indicators in the existing colours, small dependencies for caching (SWR or TanStack Query). Ask before adding anything else.
7. Never cache user-specific data in a shared/CDN cache.

---

## 3. First, rule out the most common false alarm

**`npm run dev` is always slow on first click** because Next.js compiles each page the first time it is opened. This causes exactly "delay when I click a tab".

- Ask the developer: *"Is it slow on the live/preview site, or only on localhost?"*
- Always measure on a **production build**: `npm run build && npm start`, and on the **Vercel Preview URL**.
- If it is fast in production, report that clearly. Then still apply the instant-feedback fixes (Phase B1-B3), because they help on slow networks too.

---

## 4. Phase A — Diagnose (no feature changes)

### A1. Measure these 6 interactions (production build or Preview URL)
For each one record: time until the first visible feedback, time until real content, slowest network request, and probable cause.

1. Click **Dashboard** tab
2. Click **Subjects** tab
3. Click **Notes** tab
4. Click **New note**
5. Open an existing note
6. Click **AI Chat**, send one message

How to measure:
- Chrome DevTools → **Network** tab (keep cache on for "revisit" tests). Look at the document request and the `?_rsc=` requests that Next.js makes on navigation, plus every `/api/*` call. Note the **waterfall** (requests that wait for each other).
- Chrome DevTools → **Performance** tab → record while clicking → find long tasks (red corners) and slow interactions.
- React DevTools **Profiler**: find components that re-render on every click.
- Add temporary timing logs on the server (`console.time` / `Server-Timing` header) around: auth check, each Supabase query, the OpenRouter call. Remove or keep them behind `NODE_ENV !== "production"` afterwards.
- Vercel → project → Logs / Observability: function durations for each route.

### A2. Inspect the code for these known causes
Search the project and tick each one found. Show file names.

| # | Cause to look for | How to find it |
|---|-------------------|----------------|
| 1 | Click waits for the server before the UI changes (e.g. "New note" does `await fetch(POST)` and only then opens the editor or navigates) | buttons whose handler `await`s a fetch before `setState`/`router.push` |
| 2 | No `loading.tsx` / Suspense, so Next.js waits for the whole page to render before showing anything | missing `loading.tsx` in route folders |
| 3 | Sequential awaits (auth → profile → subjects → notes) instead of parallel | consecutive `await` lines; use `Promise.all` |
| 4 | Layout or every page re-fetches user/profile data on each navigation | `getUser()` / profile query inside `layout.tsx` and pages |
| 5 | Middleware does heavy work (network auth call + DB calls) on every request, including static files | `middleware.ts` and its `matcher` |
| 6 | Data fetched in `useEffect` on every mount with no cache, so a spinner appears on each tab visit | `useEffect(() => { fetch(...) })` |
| 7 | `router.refresh()` after every mutation (refetches everything) | grep `router.refresh` |
| 8 | Caching disabled everywhere (`force-dynamic`, `revalidate = 0`, `cache: "no-store"`) without need | grep these strings |
| 9 | Plain `<a href>` or `window.location` for internal links (full page reload) | grep |
| 10 | Notes list returns full `content`; `select("*")`; no pagination; N+1 queries; missing indexes | API routes + `supabase/schema.sql` |
| 11 | Heavy libraries loaded on every page (markdown renderer, editor, charts) | bundle analyzer / imports in layout |
| 12 | Large lists re-rendering fully, search firing a request on every keystroke | list components, search inputs |
| 13 | Expensive CSS (large `backdrop-filter` blur, `transition-all`, heavy shadows) causing jank | Performance tab shows long paint/composite. **Report only; do not change design without asking.** |
| 14 | Vercel Function Region differs from the Supabase region (each query adds 100-300 ms) | compare Vercel → Settings → Functions → Function Region with Supabase → Settings → General → Region |

### A3. Diagnosis Report (then STOP)
Deliver a table:

| Interaction | Feedback after (ms) | Content after (ms) | Slowest request | Root cause(s) (# from A2) | Planned fix |
|---|---|---|---|---|---|

Also list the top 10 slowest requests. **Wait for the developer to say "continue"** before Phase B.

---

## 5. Phase B — Fix (in this priority order)

Do the **instant-feedback fixes first**, because they remove the "frozen" feeling even when the server is slow.

### B1. Instant click feedback
- Sidebar: mark the clicked tab as active **immediately** (local pending state via `useTransition` / `useLinkStatus` if the installed Next.js supports it, otherwise a small client-side state), not after the route finishes loading.
- Add a thin **top progress bar** during navigation (2-3 px, uses the existing primary colour, no layout shift). A small library such as `nextjs-toploader` is fine, or a tiny custom component.
- Buttons that trigger async work show a spinner and are disabled while pending, with no layout jump.

### B2. Instant page shells
- Add `loading.tsx` (skeletons that match the existing layout) for Dashboard, Subjects, Tasks, Notes, Chat. Wrap slow sections in `<Suspense>` so the page frame and sidebar render immediately and only the data area waits.
- Keep `next/link` for all internal navigation with prefetching on. Prefetch a tab on hover/focus of the sidebar item (`router.prefetch`) so the click is nearly instant.
- If the installed Next.js supports `experimental.staleTimes`, set a short `dynamic` value (about 30 seconds) so recently visited pages come back instantly. Verify against the docs of the installed version.

### B3. Light layout and light middleware
- The shared app layout (sidebar + top bar) must **not** refetch data on every navigation. Fetch the profile once (use `React.cache` or load it once into a context) and reuse it.
- `middleware.ts`: `matcher` only on protected routes (exclude `_next/static`, `_next/image`, images, `favicon`, `/api/health`). One auth check per request, **no DB queries**. Use the cheapest check the installed `@supabase/ssr` / `supabase-js` version offers for verifying the session (for example `getClaims()` where available). Do not weaken security: server code that authorises data access must still verify the user.

### B4. Client data cache (kills the spinner on every tab visit)
- Use SWR or TanStack Query with stale-while-revalidate: visiting a tab again shows cached data **instantly** and refreshes quietly in the background. Keep previous data while refetching.
- **Preload on hover/focus** of sidebar items (SWR `preload` / `queryClient.prefetchQuery`).
- Remove `router.refresh()` after mutations; update the cache instead.
- Debounce search inputs (about 300 ms).

### B5. Make "New note" (and every Add/Edit button) instant
- Open the editor/modal **immediately** with a local draft. Create the row on the server **in the background**.
- Use optimistic updates for create, edit, delete and mark-done: show the change first, roll back with a toast if the server fails.
- Use a temporary id for the new item and swap it for the real id when the server responds, so the API contract and database stay the same. If a backwards-compatible API change is truly needed, explain it first.
- Notes editor: autosave with debounce instead of blocking the typing.

### B6. Fast API and database
- Select only the needed columns. **The notes list must not return full `content`;** load content only when a note is opened.
- Add pagination or a sensible `limit` on lists. Remove N+1 queries. Run independent queries with `Promise.all`.
- Dashboard numbers via `count` queries (`head: true`) or one aggregated endpoint.
- Add missing indexes (`create index if not exists`) on `user_id`, `subject_id`, `due_date`, `status`, and `chat_messages (session_id, created_at)`. Provide the SQL for the developer to run in Supabase → SQL Editor.
- Remove `force-dynamic` / `revalidate = 0` / `no-store` where the data is not user-specific or does not need it. Keep user data out of shared caches.

### B7. Lighter front-end
- `next/dynamic` (lazy load) for heavy parts: markdown renderer, note editor, chat window, modals.
- `next/font` for fonts, `next/image` for images. Remove unused dependencies and CSS. Report bundle size before and after.
- Memoize heavy list items, give lists stable `key`s, and virtualize or paginate long lists. Avoid context updates on every keystroke.

### B8. Chatbot speed (behaviour must stay identical)
- Stream the OpenRouter response (`stream: true`, Server-Sent Events) and render tokens as they arrive. Keep the old non-streaming path as fallback. Update the API route and the chat UI in the **same commit**.
- Show the user's message and a typing indicator instantly.
- Run context queries (profile, subjects, tasks, selected note) in parallel; keep context compact (max 10 tasks, note about 3000 characters, last 6-10 messages).
- Do not block the reply on DB writes: save the user message in the background, the assistant message when the stream ends.
- `max_tokens` about 600, request timeout, one retry/fallback on 429 or 5xx. Model name stays in `OPENROUTER_MODEL`.
- Confirm streaming works on Vercel (Node runtime, return a `ReadableStream`, no buffering).

### B9. Vercel region (tell the developer; do not change it yourself)
If A2 #14 shows a mismatch, give click-by-click instructions: Vercel → Settings → Functions → Function Region → choose the region closest to the Supabase region → Save → redeploy. Explain that this is a project setting that affects production, so the developer decides when to apply it.

---

## 6. Phase C — Verify (Double-Think)

**C1. Automated**
```bash
npm run lint && npx tsc --noEmit && npm run build
npm start                                   # test the production build locally
node scripts/check-links.mjs https://<preview-url>   # if the Link Guard exists
```

**C2. A different method (second look)**
- Click through every tab and every Add/Edit/Delete button on the **Preview URL**, on desktop and at 360 px width, with the network throttled to "Fast 4G" in DevTools.
- Re-measure the 6 interactions from A1 and fill the before/after table.
- Review `git diff main...HEAD` for protected words (`openrouter`, `OPENROUTER`, `process.env`, `NEXT_PUBLIC_`, `middleware`, `redirect`, `supabase`, `vercel`). Every hit must be intentional and explained.
- Ask: **"What could this have broken that I did not test?"** Test it. In particular: login/logout, a second user cannot see the first user's data, data still saved after refresh, chatbot reply saved after refresh, theme and layout unchanged.

**C3. Report (exact template), then STOP**
```
## Speed Fix Report
**Root causes found:** (numbers from A2)
**What changed:** (bullets)
**Files changed:** (list)
**Before / after:**
| Interaction | Before (ms) | After (ms) |
**Bundle size before / after:**
**Protected check:**
| Item | PASS/FAIL | Evidence |
| OpenRouter chat works on preview | | |
| Auth login/logout | | |
| CRUD subjects/tasks/notes | | |
| UI/design unchanged | | |
| Links / routes still work | | |
**Manual steps for the developer:** (SQL to run, Vercel region, etc.)
**Remaining slow spots / risks:**
**Rollback:** git revert <hash>
```

---

## 7. Command Cheat Sheet
```bash
git tag pre-speedfix && git checkout -b speed-fix     # skip if on `renovation`
npm run build && npm start                            # measure here, never on `npm run dev`
npx lighthouse https://<preview-url> --view           # INP, performance score
grep -rn "router.refresh" src
grep -rnE "force-dynamic|revalidate *= *0|no-store" src
grep -rn "select(\"\*\")" src
grep -rn "<a href=\"/" src                            # internal links that should be next/link
```

---

## 8. Kick-off Prompt (paste into Antigravity with this file)
```
Read AGENTS.md, AGENTS2.md (if present) and SPEED-FIX.md completely.
My problem: clicking sidebar tabs (Subjects, Notes, Dashboard, Tasks, AI Chat) and buttons like "New note" responds with a noticeable delay, and the chatbot is slow.
Do NOT change the UI design, layout, colours, features, database structure, authentication, or chatbot behaviour. The OpenRouter integration, Vercel env var names and all existing routes/links must keep working.
Work on a branch (not main) and test on the Vercel Preview URL.
Start with Phase A (diagnose) ONLY. Measure first, show me the Diagnosis Report, and wait for me to say "continue" before changing code.
```

After the Diagnosis Report, type `continue to Phase B`. After the Speed Fix Report, review the PASS/FAIL table before merging.
