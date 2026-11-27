# Recovery Journal

A private, mobile-first daily journal: one entry per calendar day with notes, a 0-10 score and an optional photo or video.
Next.js (App Router) on Cloudflare Workers via OpenNext, with D1 (entries) and R2 (media). **There is no auth.**

## Local development

```bash
mise install            # node + pnpm
mise x -- pnpm install
mise x -- pnpm db:migrate:local
mise x -- pnpm dev      # http://localhost:3000
```

`next dev` talks to local D1/R2 emulation stored in `.wrangler/state` (same code path as production).

## Preview on the Workers runtime

```bash
mise x -- pnpm preview  # OpenNext build + wrangler dev, http://localhost:8787
```

Run `db:migrate:local` first. Check this before deploying: it behaves differently from `next dev`.

## Deploy checklist

1. `npx wrangler d1 create recovery-journal`, then paste the printed `database_id` into `wrangler.jsonc`.
2. `npx wrangler r2 bucket create recovery-journal-media`
3. `pnpm db:migrate:remote`
4. `pnpm deploy`
5. Put **Cloudflare Access** in front of the Worker (Zero Trust > Access > Applications). Without it anyone with the URL can read and write.

## Checks

`pnpm lint`, `node_modules/.bin/tsc --noEmit`, `node --experimental-strip-types --test lib/*.test.ts`, `pnpm build`.
