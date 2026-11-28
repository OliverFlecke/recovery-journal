# Recovery Journal – Implementation Plan

One journal entry per calendar day: `date`, `text`, optional `image`/`video`, `score` (0–10).
Main screen: month calendar → pick a day → read-only view if an entry exists (with Edit button), edit form if not.

## Decisions

### Database: raw D1 + wrangler migrations (no Prisma)

Prisma _can_ run on D1 (`@prisma/adapter-d1` driver adapter, still has quirks with Workers bundle size
and migrations being applied via `wrangler d1 migrations` rather than `prisma migrate`). For one table and
three queries it is overkill. We use:

- `wrangler d1 migrations` for schema (`migrations/0001_init.sql`), applied locally and remotely with the same command.
- Plain parameterised SQL via `env.DB.prepare(...).bind(...)`, wrapped in a tiny typed `lib/db.ts`.
- If the schema grows, Drizzle (D1 support, tiny runtime) is the upgrade path, not Prisma.

### Hosting / local dev: OpenNext for Cloudflare + wrangler

- `@opennextjs/cloudflare` + `wrangler`. Bindings `DB` (D1) and `MEDIA` (R2) are read with `getCloudflareContext()`.
- `initOpenNextCloudflareForDev()` in `next.config.ts` makes the bindings available in plain `next dev`,
  backed by local state in `.wrangler/state` (local sqlite + local R2 emulation). So local == same code path as prod.
- `pnpm preview` (opennext build + `wrangler dev`) to check the real Workers runtime before deploying.
- **Risk:** `next.config.ts` has `cacheComponents` / `partialPrefetching` / `reactCompiler` on. OpenNext
  support for cacheComponents on Next 16.4 must be verified in step 1; if it breaks the build we turn it off
  (the app is fully dynamic anyway) and note it in AGENTS.md.
  **Outcome (step 6):** it hangs every request in `pnpm preview`; `cacheComponents` and `partialPrefetching` are now off (`reactCompiler` kept).

### Media

- Stored in R2 under key `media/<uuid>.<ext>`; entry row stores `media_key` + `media_type` (MIME).
- Upload goes through a Route Handler (`POST /api/media`), not a server action: server actions default to a 1 MB body limit,
  which video exceeds. Returns the key; the entry save action then stores the key.
  Serving: `GET /api/media/[key]` streams from R2 with `Content-Type` and Range support (needed for video seeking on iOS).
- Validate MIME (`image/*`, `video/*`) and a max size (e.g. 50 MB) server-side.
- Replacing/removing media deletes the old R2 object.

### Auth

Cloudflare Access gates the app (allow-list of 2-3 emails); the Worker also verifies the Access JWT (`lib/access.ts`). One shared journal for everyone allowed in; per-user journals would need a `user_email` column keyed with `date`.

## Data model (`migrations/0001_init.sql`)

```sql
CREATE TABLE entries (
  date       TEXT PRIMARY KEY,                       -- 'YYYY-MM-DD'
  body       TEXT NOT NULL DEFAULT '',
  score      INTEGER NOT NULL CHECK (score BETWEEN 0 AND 10),
  media_key  TEXT,
  media_type TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```
Save = upsert on `date`.

## Server actions (`app/actions.ts`, `'use server'`)

- `getEntry(date)` → entry | null
- `getMonthSummary(year, month)` → `{date, score}[]` (calendar dots / colour by score)
- `saveEntry(formData)` → validates (date format, score int 0–10, body length), upserts, revalidates.

## Components (each small, CSS module each, state at the lowest level that needs it)

- `app/page.tsx` – server component; reads `?date=` search param (default today), fetches entry.
- `Calendar` – month grid; month navigation is local state; selecting a date navigates to `?date=`.
- `EntryView` – read-only display + Edit button (edit toggle is local state in `EntryPanel`).
- `EntryForm` – textarea, `MediaPicker`, `ScoreInput`, Save.
- `MediaPicker`, `ScoreInput`, `MediaDisplay` – leaf components.
- Mobile first: single column, ≥44px touch targets, `100dvh`-safe layout, `<input type=file accept="image/*,video/*">`.

## Steps (one subagent each → main agent reviews → conventional commit)

0. Plan + AGENTS.md update. _(main agent)_
1. **Cloudflare + D1 scaffold**: deps, `wrangler.jsonc` (D1 + R2 bindings), `open-next.config.ts`, `initOpenNextCloudflareForDev`,
   migration 0001, `lib/db.ts`, pnpm scripts (`db:migrate:local`, `db:migrate:remote`, `preview`, `deploy`, `cf-typegen`). Verify `pnpm dev` can query D1.
2. **Entries data layer**: `lib/entries.ts` (SQL), server actions + validation. Verify via a temporary script/page, then remove it.
3. **Media**: R2 upload + serve route handlers, validation, cleanup of replaced media.
4. **Calendar component**: month view, prev/next, marks days with entries, selected day, `?date=` navigation.
5. **Entry panel**: view / edit toggle, form, score input, media picker + display, wired to actions. No entry → starts in edit mode.
6. **Polish + end-to-end check** on a mobile viewport (Playwright): create, view, edit, navigate months, upload image + video; lint; `pnpm preview` smoke test; README deploy notes.

## Conventions

CSS Modules only; biome for lint/format (`pnpm lint`); conventional commits (enforced by hk); no new deps without need.
