<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Recovery Journal

Mobile-first journal for tracking injury recovery. One entry per day: date, text, optional image/video, score 0–10.
Full plan and decisions: `.claude/plan.md` — read it before starting work and keep it current.

### Stack
- Next.js App Router (see warning above), React 19, React Compiler on. Package manager: pnpm (via mise).
- Data: Cloudflare D1 (raw SQL, no ORM) + R2 for media. Bindings `DB` and `MEDIA`, read via `getCloudflareContext()` from `@opennextjs/cloudflare`.
- Local dev uses wrangler's local D1/R2 state (`.wrangler/`, gitignored) through `initOpenNextCloudflareForDev()`; no separate DB to run.
- Styling: CSS Modules only (`Component.module.css` next to `Component.tsx`). No Tailwind/CSS-in-JS.

### Conventions
- Reads/writes to the data layer go through server actions in `app/actions.ts`. Exception: media upload/serve are route handlers (server action body limit is too small for video).
- Validate all server action / route handler input on the server; they are public POST endpoints.
- Keep components small. Keep state in the lowest component that needs it; prefer server components, add `'use client'` only at leaves.
- Dates are `YYYY-MM-DD` strings (no timezone math on the server; "today" comes from the client's local date).
- Schema changes: add a new file in `migrations/` (never edit an applied one), then `pnpm db:migrate:local`.

### Commands
- `pnpm dev` – local dev with D1/R2 bindings
- `pnpm lint` / `pnpm format` – biome
- `pnpm db:migrate:local` / `pnpm db:migrate:remote` – apply D1 migrations
- `pnpm preview` – build with OpenNext and run in the Workers runtime; `pnpm deploy` – deploy
- Commits: conventional commits (enforced by hk); one commit per plan step. Commit with `mise x -- git commit` so hook tools (betterleaks) are on PATH. If `pnpm lint` prints only an ESLint JSON error, run `node_modules/.bin/biome check` instead. `mise.toml` is user-local, don't commit it.
