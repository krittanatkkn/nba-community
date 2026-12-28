# NBA Community

Free, non-commercial fan site: scoreboard, league table, schedule, team and player stats, and discussion.
Read [docs/STATUS.md](docs/STATUS.md) first, then the current milestone in [docs/PLAN.md](docs/PLAN.md).

## Commands

Node 26 is required (`.node-version`).

| Command | Purpose |
|---|---|
| `npm ci` | Install exact versions |
| `npm run dev` | Local site at http://localhost:3000, no keys needed |
| `npm run lint`, `npm run typecheck`, `npm test` | Checks; safe to run in parallel |
| `npm run build` | Production build |
| `npm run test:e2e` | Browser tests at 360 px and 1280 px; run `build` first. Uses Edge locally, Chromium in CI |
| `npm run test:integration`, `npm run test:member` | Sync and member journey; need a local Supabase, so they run in CI |
| `npx supabase test db` | Database rules; needs Docker, so it runs in CI |

## Stack

Next.js 16 App Router with Cache Components, React 19, TypeScript strict, Tailwind CSS 4, Vitest, Playwright.
Supabase (Postgres, Auth, Cron, Edge Functions). Hosting: Vercel Hobby.
Next.js 16 differs from older versions: read `node_modules/next/dist/docs/` before using an API ([AGENTS.md](AGENTS.md)).

## Folder map

| Path | Content |
|---|---|
| `src/app` | Pages, loading, error and not-found states |
| `src/components` | Shared interface pieces |
| `src/lib/games` | Game types, rules, sample data; `source.ts` is the only place pages get games |
| `src/lib/member.ts`, `src/lib/supabase` | Signed-in member, database clients. `admin.ts` bypasses RLS and is for sports data only |
| `src/lib/site.ts` | Name, disclaimer, navigation (list only pages that exist) |
| `src/app/globals.css` | Design tokens |
| `supabase/migrations`, `supabase/tests` | Tables, access rules and their tests |
| `supabase/functions/sync` | The sync. `plan.ts` decides, `provider.ts` calls, `shape.ts` maps, `store.ts` writes |
| `tests/unit`, `tests/integration`, `tests/e2e` | Vitest and Playwright |
| `docs` | Plan, status, decisions, limits, backlog |
| `.wiki` | Research articles; start at `.wiki/wiki/concepts/_index.md`. Query it before researching again |

## Hard rules

1. Every service must be free with no card. Check official docs and update [docs/FREE_PLAN_LIMITS.md](docs/FREE_PLAN_LIMITS.md) first. If something needs payment, stop and offer a free alternative.
2. Non-commercial: no ads, payments, donations, betting or prizes.
3. No NBA or team logos, player photos, video or highlights. Team names in plain text, our own colours and initials. Footer: "Unofficial fan project, not affiliated with the NBA".
4. Data comes from the Highlightly API only. No scraping.
5. Never print, commit or ask for a secret. `.env.example` holds names only.
6. No predictions or fantasy features. New ideas go to [docs/BACKLOG.md](docs/BACKLOG.md).

## Data rules

- Only the scheduled Supabase Edge Function calls Highlightly. Pages read Postgres.
- Highlightly allows storing and displaying its data, but not redistributing it. Never expose sports tables to `anon` or `authenticated`, and add no export, feed or public JSON endpoint for them.
- 100 requests a day, shared with the owner's earlier app (up to 8). The sync uses at most 87 and stops at the reserve of 5, back off on 429, log every run in `sync_runs`.
- Show "Updated X minutes ago". Never call scores live.
- Label our own averages "calculated by us"; hide them until the backfill is complete.
- Store UTC, display the visitor's time zone.
- Fixtures contain made-up results and players. Never commit provider data.

- Live migrations: `supabase db push` cannot connect from the owner's network. Use `scripts/bundle-migrations.mjs` ([docs/SETUP.md](docs/SETUP.md), step 2).

## Security and quality

- RLS on every table, with policies in the same migration as the table. Test as visitor, member, other member and moderator.
- The Supabase secret key is server-only.
- Validate on the server, rate-limit in the database, render user content as text.
- Never show an email address publicly.
- One live database: migrations are add-only, tested in CI first, and run only after the owner agrees.
- WCAG AA, keyboard support, 360 px first. Every page has loading, empty and error states.

## Git

- Never commit to `main` after the first commit. Branches: `feat/`, `fix/`, `chore/`, `docs/`.
- Conventional Commits. Small changes join the current branch; medium or large ones get a branch, a changelog note and a pull request.
- Before each push, list the files and check for secrets.
- Open the pull request, then stop. The owner merges.

## Way of working

- One milestone at a time. At the end: lint, type check, tests, build, then walk the preview at phone and laptop width.
- Report what was verified and what was not, update STATUS.md, and wait for "continue".
- If the same fix fails twice, stop, explain and offer options.
- Never claim something works without having run it.
