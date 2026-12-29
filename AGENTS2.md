# AGENTS2.md — StudyMate AI Renovation Playbook

> This file is a **second set of instructions** for an already-built, already-deployed app.
> `AGENTS.md` describes what the app is. **This file describes how to renovate it safely.**
> Where the two conflict about *how to change things*, this file wins. Where they conflict about *what the app must do*, `AGENTS.md` wins.
> The developer is a beginner. Explain every manual step (Vercel, Supabase, OpenRouter dashboards) click by click.

---

## 0. Mission

Renovate StudyMate AI in this order, **one stage at a time**:

1. **Speed**: pages, navigation, API, database and chatbot feel fast.
2. **Theme**: a multi-colour theme picker (like the reference screenshot) plus Day/Night mode.
3. **Professional look**: a consistent design system applied to every page.
4. **Safety**: the live site, the OpenRouter chatbot, Vercel deployment, Supabase auth and every link keep working the whole time.

### Reference screenshot (the user provided it)
The login page shows a green primary button ("Sign in"), a row with **Register** and **Forgot password?**, and below it a **Theme** row: the label "Theme" on the left and, on the right, a light grey pill holding **five round colour swatches**: green (selected, with a white gap and a green outer ring), dark slate/navy, blue, teal, purple.
Recreate this picker faithfully (Section 6) and use the same green as the default brand colour.

---

## 1. Absolute Rules (never break these)

1. **Do not change features, database tables/columns, authentication flow, or chatbot behaviour.** Allowed additions: DB indexes (`create index if not exists`), a `/api/health` route, theme preferences stored in `localStorage`.
2. **Every existing route keeps working** (`/`, `/login`, `/signup`, `/dashboard`, `/subjects`, `/tasks`, `/notes`, `/chat`, `/settings`, and every `/api/*`). If a path ever must change, add a permanent redirect in `next.config` and tell the user first. Default: do not rename anything.
3. **Never work on `main`.** All work happens on branch `renovation`. Vercel builds a *Preview URL* for it, and the live site stays untouched until the user approves the final merge.
4. **Never print, log, commit or paste secret values** (`OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, anon keys). Refer to them by name only.
5. **No destructive commands:** no `git push --force`, no `git reset --hard` on shared branches, no database reset/drop/truncate, no deleting env vars, no deleting Vercel projects or deployments.
6. **No new paid services or heavy dependencies** without asking. Prefer what the project already uses.
7. **If unsure, stop and ask.** Do not guess about anything in Section 2.
8. **One stage at a time.** After each stage, send the Stage Report (Section 4) and **wait** for the user to say "continue".

---

## 2. Protected Contract (links and integrations that must never break)

Create `docs/PROTECTED.md` in Stage 0 by copying this table and filling in the real values found in the code (names only, never secret values).

### 2.1 OpenRouter
| Item | Must stay the same |
|------|--------------------|
| Endpoint | `https://openrouter.ai/api/v1/chat/completions` |
| Auth | `Authorization: Bearer ${process.env.OPENROUTER_API_KEY}`, server-side only, never `NEXT_PUBLIC_` |
| Headers | `HTTP-Referer` (site URL) and `X-Title: StudyMate AI` |
| Model | read from `process.env.OPENROUTER_MODEL`, never hard-coded |
| App route | `POST /api/chat` keeps accepting the same body (`sessionId?`, `message`, optional note context) |
| Behaviour | same system prompt, same context building (subjects, tasks, note), history persisted in `chat_messages` |

If streaming is added (Stage 1), the old JSON path must keep working as a fallback, the frontend and API must be updated **together** in the same commit, and the change must be tested on the Preview URL before reporting.

### 2.2 Vercel
| Item | Must stay the same |
|------|--------------------|
| Env var **names** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `NEXT_PUBLIC_SITE_URL` (plus any others found by `grep -r "process.env" src`) |
| Project settings | framework preset, root directory, build and install commands, Node version: do not change |
| Config files | `next.config.*` and `vercel.json` (if present): minimal, additive edits only; explain each edit |
| Live URL | production domain unchanged; no hard-coded domains anywhere in code (use env or relative URLs) |
| New env vars | if a stage truly needs one, **ask first** and tell the user to add it in Vercel → Settings → Environment Variables for **Production, Preview and Development** |

### 2.3 Supabase
| Item | Must stay the same |
|------|--------------------|
| Tables / columns / RLS policies | unchanged (indexes may be added) |
| Auth | email + password flow, middleware redirects, cookies handling via `@supabase/ssr` |
| URL Configuration | Site URL and Redirect URLs unchanged on production |

### 2.4 Preview-deployment gotchas (tell the user at Stage 0)
These are the usual reasons a preview "breaks" even though the code is fine:
1. **Env vars not enabled for Preview.** In Vercel → Settings → Environment Variables, each variable must have the **Preview** box ticked, otherwise chat and auth fail on preview URLs.
2. **Supabase redirect URLs.** To test login on preview URLs, the user adds `https://*.vercel.app/**` (or their project's preview pattern) to Supabase → Authentication → URL Configuration → Redirect URLs. Remove or tighten it after the project is finished.
3. **`NEXT_PUBLIC_SITE_URL` points to production.** If the OpenRouter `HTTP-Referer` or auth redirects depend on it, use a tiny helper that falls back to `https://${process.env.VERCEL_URL}` on previews. Add it only if previews really need it.

### 2.5 Link Guard (build in Stage 0, run at the end of EVERY stage)
- `GET /api/health` returns only booleans and no secrets:
  `{ ok, supabaseConfigured, openrouterKeyPresent, modelConfigured }`.
  It must **not** call OpenRouter (saves quota) and must not reveal values.
- `scripts/check-links.mjs` takes a base URL (`node scripts/check-links.mjs https://<preview-url>`) and checks:
  - public pages (`/`, `/login`, `/signup`) return 200
  - protected pages (`/dashboard`, `/subjects`, `/tasks`, `/notes`, `/chat`, `/settings`) return 200 or redirect to `/login` (never 404/500)
  - `/api/health` returns `ok: true`
  - every external link in the landing page and footer (GitHub repo, docs, etc.) returns 200/301/302
  - prints a clear PASS/FAIL table and exits non-zero on failure
- After each stage, run it against the **Preview URL** and include the table in the Stage Report.
- Do a real chatbot test after every stage: log in on the preview, send "What should I study today?", confirm a real answer arrives and that it is saved after refresh.

---

## 3. Git, Preview and Rollback Workflow

```bash
git checkout main && git pull
git tag pre-renovation                  # permanent restore point
git checkout -b renovation
# ...work, then per stage:
git add -A && git commit -m "stage-N: short description"
git push -u origin renovation           # Vercel creates a Preview URL automatically
```
- The user finds the Preview URL in Vercel → Deployments (or the GitHub PR / commit status).
- **Rollback options** (explain to the user):
  1. Production is untouched until merge, so just don't merge.
  2. After merge: Vercel → Deployments → pick the last good deployment → **Promote to Production / Instant Rollback**.
  3. Code: `git revert <commit>` or restore tag `pre-renovation`.
- Final merge happens only in Stage 6 via a Pull Request, after the user approves.

---

## 4. The Double-Think Protocol (applies to EVERY stage)

For each stage run these six steps in order. Do not skip any.

**A. THINK before coding.** Write 5 lines: goal, files you will touch, which Protected Contract items are at risk, how you will test, how you will undo it.

**B. IMPLEMENT** in small commits. Touch the fewest files possible. No unrelated refactors.

**C. VERIFY #1: automated.**
```bash
npm run lint && npx tsc --noEmit && npm run build
node scripts/check-links.mjs https://<preview-url>
```

**D. VERIFY #2: a different method (the "second look").**
- Click through every affected page on the Preview URL, on desktop **and** at 360px width.
- Review `git diff main...renovation` and search it for the protected words: `openrouter`, `OPENROUTER`, `process.env`, `NEXT_PUBLIC_`, `redirect`, `middleware`, `supabase`, `vercel`. Every hit must be intentional and explained.
- Ask yourself out loud: **"What could this change have broken that I did not test?"** Test that too.

**E. REPORT** using exactly this template:

```
## Stage N Report
**What changed:** (3-6 bullets)
**Files changed:** (list)
**Protected Contract check:**
| Item | Status | Evidence |
| OpenRouter chat works on preview | PASS/FAIL | ... |
| /api/health ok | PASS/FAIL | ... |
| Link Guard (check-links) | PASS/FAIL | ... |
| Auth login/logout | PASS/FAIL | ... |
| CRUD (subjects/tasks/notes) | PASS/FAIL | ... |
**Before / after numbers:** (if relevant)
**Risks or things I'm unsure about:**
**Rollback:** git revert <hash>
**Manual steps for the user:** (exact clicks)
```

**F. STOP.** Wait for the user to type "continue". Fix every FAIL before asking to continue.

---

## 5. Stages

### Stage 0: Baseline & Safety Net (no visual changes)
1. Create tag `pre-renovation` and branch `renovation` (Section 3).
2. Inventory and write `docs/BASELINE.md`: framework/library versions, list of routes and API routes, every `process.env.*` name used, the OpenRouter call code location, `next.config`/`vercel.json` contents, current `npm run build` result.
3. Write `docs/PROTECTED.md` (Section 2 tables, filled with real names).
4. Build the **Link Guard**: `/api/health` and `scripts/check-links.mjs` (Section 2.5).
5. Record baseline timings on the *production build* (`npm run build && npm start`) and on the live site: time to open each page, time for the first chatbot reply. Put them in `docs/BASELINE.md`.
6. Tell the user the Preview-gotcha steps (Section 2.4).
✅ Done when: build passes, Link Guard passes on the live URL, baseline numbers are recorded.

### Stage 1: Speed (no visual changes)
**Measure first, change second.**
- Add temporary timing logs (`console.time`/`Server-Timing`) to each API route: auth check, each DB query, OpenRouter call. List the 10 slowest requests in a table before touching code.
- Check that the **Vercel Function Region matches the Supabase region**. If not, tell the user how to change it (Vercel → Settings → Functions → Function Region).

**Navigation and loading**
- All internal navigation uses `next/link` (prefetch on). No full-page reloads.
- Middleware only on protected routes (`matcher`), one auth check per request, no extra DB calls.
- Remove data waterfalls: fetch on the server or use `Promise.all`; no sequential fetch-in-`useEffect` chains.
- `loading.tsx` / Suspense **skeletons** for Dashboard, Subjects, Tasks, Notes, Chat, matching the current layout (no layout shift).
- Client cache (SWR or TanStack Query, stale-while-revalidate): revisiting a tab is instant; optimistic updates for create/edit/delete/mark-done.
- Lazy-load heavy parts with `next/dynamic` (react-markdown, note editor, chat window, modals). `next/font` for fonts, `next/image` for images. Remove unused dependencies/CSS. Report bundle size before and after.

**API and database**
- No `select("*")`: select only needed columns. The notes **list** must not return full `content`.
- Add limits/pagination, avoid N+1, combine independent queries with `Promise.all`.
- Dashboard stats via count queries (`head: true`) or one aggregated endpoint.
- Add missing indexes with `create index if not exists` (`user_id`, `subject_id`, `due_date`, `status`, `chat_messages(session_id, created_at)`).
- Never put user-specific data in shared caches. Add request timeouts.

**Chatbot speed (behaviour identical, delivery faster)**
- Stream the OpenRouter response (`stream: true`, SSE) and render tokens as they arrive; keep the non-streaming path as fallback.
- Show the user's message instantly and a typing indicator immediately.
- Run context queries in parallel; keep context compact (max 10 tasks, note about 3000 characters, last 6-10 messages).
- Don't block the reply on DB writes: save the user message in the background, save the assistant message after the stream ends.
- Sensible `max_tokens` (about 600), timeout, one retry or fallback on 429/5xx. Model name stays in `OPENROUTER_MODEL`.
- Confirm streaming works on Vercel (Node runtime, `ReadableStream`, no buffering).

✅ Done when: before/after table shows improvement, nothing visual changed, chatbot works on Preview and history persists, Link Guard passes.

### Stage 2: Design System & Multi-Theme Picker
See Section 6 for the full spec. Deliver tokens, ThemeProvider, `ThemePicker`, and base components, then switch the existing pages over to tokens **without changing layout or features**.

### Stage 3: Professional Polish, page by page
Apply the design system and polish in this order, one page at a time, using the Double-Think Protocol lightly per page (full protocol at the end of the stage):
1. Login / Signup (reference screenshot layout) and Forgot password flow
2. Landing page
3. App shell (sidebar, top bar, mobile bottom navigation)
4. Dashboard
5. Subjects, Tasks, Notes
6. AI Chat (theme-aware bubbles, code blocks, suggested prompts; **same logic**)
7. Settings (new "Appearance" section: mode + accent picker)
8. Empty, loading, error, 404 and 500 states

Professional checklist (Section 7) must be satisfied on every page.

### Stage 4: QA, Accessibility, Lighthouse
- Run Lighthouse on the Preview URL (`npx lighthouse <url> --view`) for landing, login and dashboard. Target **90+** for Performance, Accessibility, Best Practices, SEO. Fix what is reasonable and list what remains.
- Keyboard-only test, visible focus, WCAG AA contrast **in all 5 accents × Day/Night** (10 combinations).
- Test at 360px, 768px, 1280px. Test Chrome plus one other browser if possible.
- Full end-to-end checklist from `AGENTS.md` Section 16 on the Preview URL, in at least two accents and both modes.
- Console must be free of errors and warnings on the main flows.

### Stage 5: Documentation
- Update `README.md`: new screenshots (Day and Night, 2 accents), theme system explanation, performance notes (before/after table), architecture unchanged, how to run Link Guard.
- Keep `docs/BASELINE.md` and `docs/PROTECTED.md`.

### Stage 6: Release
1. Open a Pull Request `renovation → main` with the full change list and all Stage Reports linked.
2. User reviews the Preview URL and approves.
3. Merge. Wait for Vercel production deploy.
4. Run `node scripts/check-links.mjs https://<live-url>` and a live chatbot test.
5. If anything fails: Vercel Instant Rollback first, investigate second.
6. Tell the user to remove any wildcard redirect URLs they added to Supabase for previews (Section 2.4).

---

## 6. Theme System Spec

### 6.1 Concept
Two independent settings:
- **Accent theme** (the 5 swatches from the screenshot): `emerald` (default), `slate`, `blue`, `teal`, `violet`.
- **Mode**: `light` (Day) or `dark` (Night), with "system" as default.

Any accent works in both modes (5 × 2 = 10 looks). If a Day/Night toggle already exists, **merge it into this system**; never leave two competing theme systems.

### 6.2 Implementation
- Mode: `next-themes` with `attribute="class"`, `defaultTheme="system"`, `enableSystem`.
- Accent: `data-accent="emerald|slate|blue|teal|violet"` on `<html>`, stored in `localStorage` key `studymate-accent`, managed by a small `AccentProvider` + `useAccent()` hook.
- **No flash on load:** an inline script in `<head>` (in `layout.tsx`) reads `localStorage` and sets `data-accent` before first paint; add `suppressHydrationWarning` to `<html>`.
- All colours come from CSS variables in `globals.css`. Map them in Tailwind (`theme.extend.colors` for v3, `@theme` for v4) as `bg`, `surface`, `surface-2`, `text`, `muted`, `border`, `primary`, `primary-hover`, `on-primary`.
- **Replace every hard-coded colour** (`bg-white`, `text-gray-*`, `#fff`, etc.) with tokens. `grep` for leftovers at the end of the stage.
- No database change. Preferences live in the browser only.

### 6.3 Tokens
```css
:root {                         /* Day, Emerald */
  --bg:#F6F8FA; --surface:#FFFFFF; --surface-2:#F1F5F9;
  --text:#0F172A; --muted:#5B6577; --border:#E2E8F0;
  --primary:#0B8053; --primary-hover:#096B45; --on-primary:#FFFFFF;
  --ring: color-mix(in srgb, var(--primary) 40%, transparent);
  --success:#15803D; --warning:#B45309; --danger:#BE123C;
  --radius:12px;
}
[data-accent="slate"]  { --primary:#1F2937; --primary-hover:#111827; }
[data-accent="blue"]   { --primary:#2563EB; --primary-hover:#1D4ED8; }
[data-accent="teal"]   { --primary:#0E7490; --primary-hover:#155E75; }
[data-accent="violet"] { --primary:#7C3AED; --primary-hover:#6D28D9; }

.dark {                         /* Night, base neutrals */
  --bg:#0B1220; --surface:#111A2E; --surface-2:#16213A;
  --text:#E7ECF6; --muted:#9AA7BD; --border:#22304A;
  --on-primary:#0B1220;
  --success:#4ADE80; --warning:#FBBF24; --danger:#FB7185;
}
.dark[data-accent="emerald"] { --primary:#34D399; --primary-hover:#6EE7B7; }
.dark[data-accent="slate"]   { --primary:#CBD5E1; --primary-hover:#F1F5F9; }
.dark[data-accent="blue"]    { --primary:#60A5FA; --primary-hover:#93C5FD; }
.dark[data-accent="teal"]    { --primary:#22D3EE; --primary-hover:#67E8F9; }
.dark[data-accent="violet"]  { --primary:#A78BFA; --primary-hover:#C4B5FD; }
```
- The Emerald *swatch* colour is the screenshot's green (eyedrop it, about `#0F9D63`). The *button* colour is a slightly deeper green so white text passes WCAG AA (4.5:1). If any combination fails contrast, adjust the shade, not the layout.
- Soft tints (badges, active nav, chips): `color-mix(in srgb, var(--primary) 12%, transparent)`.
- Swatch colours shown in the picker: emerald `#0F9D63`, slate `#1F2937`, blue `#2563EB`, teal `#0E7490`, violet `#7C3AED`.

### 6.4 `ThemePicker` component (match the screenshot)
- Layout: a row with label **"Theme"** (muted, left) and a **pill container** (right, light grey `--surface-2`, fully rounded, small padding) containing 5 circular swatches (about 24-28px, 8px gap).
- Selected swatch: **white inner gap + 2px outer ring in its own colour** (exactly like the green one in the screenshot).
- Accessibility: `role="radiogroup"` with `aria-label="Theme"`; each swatch `role="radio"`, `aria-checked`, `aria-label="Emerald theme"` etc.; arrow keys move selection; visible focus ring; tap target at least 44px (use padding around the swatch).
- Clicking applies instantly (no reload), smooth 200ms colour transition, respect `prefers-reduced-motion`.
- Placement: (1) login and signup pages, in the row under "Register / Forgot password?"; (2) Settings → Appearance (together with the Day/Night/System mode control); (3) compact version in the app top bar (popover or small button).

---

## 7. Professional Look Checklist (every page)

**Design system**
- Type: one body font (Inter) and one heading font; a consistent scale (12/14/16/20/24/32); body text at least 16px on mobile inputs.
- Spacing on a 4/8px grid; radii 8/12/16; subtle layered shadows; 1px borders from tokens.
- Shared components with all states (default, hover, focus-visible, active, disabled, loading): Button (primary/secondary/ghost/danger), Input/Select/Textarea, Card, Badge, Modal, Dropdown, Toast, Skeleton, EmptyState, ConfirmDialog.
- Icons: `lucide-react` only, consistent size and stroke. No emoji as UI icons.

**Pages**
- Consistent page header: title, one-line description, primary action on the right.
- Every list has: skeleton while loading, friendly empty state with one clear button, readable error with Retry.
- Auth pages: centred card, clear hierarchy, inline validation, show/hide password, working "Forgot password?" (if it exists keep it working; if missing, implement with `supabase.auth.resetPasswordForEmail` and a `/reset-password` page, and tell the user which Supabase redirect URL to add).
- Landing: hero, 3-4 feature blocks, "How it works" in 3 steps, short FAQ, footer with working links. Real copy, no lorem ipsum.
- Metadata: page titles, description, favicon/app icon, Open Graph image, `lang` attribute, `not-found.tsx`, `error.tsx`.
- Cleanup: remove `console.log`s, dead code, unused components and assets.

**Quality bars**
- WCAG AA contrast in every accent × mode, visible focus, labels on all inputs, alt text.
- Responsive from 360px; no horizontal scrolling; mobile bottom navigation or menu.
- Motion: subtle (150-250ms), none that blocks interaction, honours reduced-motion.

---

## 8. Command Cheat Sheet

```bash
# Quality
npm run lint
npx tsc --noEmit
npm run build && npm start                    # always measure speed on this, never on `npm run dev`

# Link Guard
node scripts/check-links.mjs http://localhost:3000
node scripts/check-links.mjs https://<preview-url>

# Performance and quality audits
npx lighthouse https://<preview-url> --view
ANALYZE=true npm run build                    # only if @next/bundle-analyzer is configured

# Find risky leftovers
grep -rn "select(\"\*\")" src
grep -rniE "bg-white|text-gray-|#fff\b|#000\b" src     # hard-coded colours to replace with tokens
grep -rn "process.env" src                              # env inventory (names only)

# Vercel CLI (optional)
npx vercel env ls                                       # shows variable NAMES and environments
npx vercel ls                                           # recent deployments
```

---

## 9. Kick-off Prompt (paste into Antigravity together with this file)

```
Read AGENTS.md and AGENTS2.md completely. AGENTS2.md is the renovation playbook.
Do NOT change features, database structure, authentication, or chatbot behaviour.
The OpenRouter integration, Vercel deployment, Supabase configuration and all links in the Protected Contract must keep working at every step.
Work only on branch `renovation`, never on main.
Start with Stage 0 ONLY. Follow the Double-Think Protocol (think, implement, verify twice with different methods, report, stop).
When you finish Stage 0, send the Stage Report and wait for me to say "continue".
```

### Prompts to type after each Stage Report
```
continue to Stage 1          # speed
continue to Stage 2          # theme system
continue to Stage 3          # professional polish
continue to Stage 4          # QA, accessibility, Lighthouse
continue to Stage 5          # documentation
continue to Stage 6          # release via pull request
```

### If something breaks
```
Stop. Something broke: <describe it>. Do not add new features.
1) Compare with tag pre-renovation to find the cause.
2) Check the Protected Contract (docs/PROTECTED.md) item by item.
3) Fix it with the smallest possible change, re-run the Link Guard and a live chatbot test, then report.
```
