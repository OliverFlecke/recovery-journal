# Recovery Journal

[![Build and deploy](https://github.com/OliverFlecke/recovery-journal/actions/workflows/main.yml/badge.svg)](https://github.com/OliverFlecke/recovery-journal/actions/workflows/main.yml)
[![Renovate](https://github.com/OliverFlecke/recovery-journal/actions/workflows/renovate.yaml/badge.svg)](https://github.com/OliverFlecke/recovery-journal/actions/workflows/renovate.yaml)

A private, mobile-first daily journal: one entry per calendar day with notes, a 0-10 score and an optional photo or video.
Next.js (App Router) on Cloudflare Workers via OpenNext, with D1 (entries) and R2 (media).

## Local development

```bash
mise install            # node + pnpm
pnpm install
pnpm db:migrate:local
pnpm dev      # http://localhost:3000
```

`next dev` talks to local D1/R2 emulation stored in `.wrangler/state` (same code path as production).

## Preview on the Workers runtime

```bash
pnpm preview  # OpenNext build + wrangler dev, http://localhost:8787
```

Run `db:migrate:local` first. Check this before deploying: it behaves differently from `next dev`.

## Deploy checklist

1. `npx wrangler d1 create recovery-journal`, then paste the printed `database_id` into `wrangler.jsonc`.
2. `npx wrangler r2 bucket create recovery-journal-media`
3. `pnpm db:migrate:remote`
4. `pnpm deploy`
5. Put **Cloudflare Access** in front of the Worker (Zero Trust > Access > Applications > Add > Self-hosted):
   - Application domain: the Worker's hostname. Protect every hostname that reaches it, or disable `workers.dev`.
   - Policy: Allow, include the emails of the 2-3 people who may use it.
   - Copy the application's **AUD tag** and your team domain (`<team>.cloudflareaccess.com`) into `vars` in `wrangler.jsonc` (`CF_ACCESS_AUD`, `CF_ACCESS_TEAM_DOMAIN`), then redeploy.
   - The Worker verifies the `Cf-Access-Jwt-Assertion` JWT on every page, server action and media request (`lib/access.ts`). With the vars empty it rejects everything.
   - Local: `pnpm dev` skips the check. For `pnpm preview` create `.dev.vars` containing `ACCESS_BYPASS=1` (gitignored, never deploy it).
