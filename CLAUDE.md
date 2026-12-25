# NBA Community

Free, non-commercial fan site: scoreboard, league table, schedule, team and player stats, and discussion.
Read [docs/STATUS.md](docs/STATUS.md) first, then the current milestone in [docs/PLAN.md](docs/PLAN.md).

## Hard rules

1. Every service must be free with no card. Check official docs and update [docs/FREE_PLAN_LIMITS.md](docs/FREE_PLAN_LIMITS.md) first. If something needs payment, stop and offer a free alternative.
2. Non-commercial: no ads, payments, donations, betting or prizes.
3. No NBA or team logos, player photos, video or highlights. Team names in plain text, our own colours and initials. Footer: "Unofficial fan project, not affiliated with the NBA".
4. Data comes from the Highlightly API only. No scraping.
5. Never print, commit or ask for a secret. `.env.example` holds names only.
6. No predictions or fantasy features. New ideas go to [docs/BACKLOG.md](docs/BACKLOG.md).

## Data rules

- Only the scheduled Supabase Edge Function calls Highlightly. Pages read Postgres.
- 100 requests a day, shared across everything. Stop at the reserve of 5, back off on 429, log every run in `sync_runs`.
- Show "Updated X minutes ago". Never call scores live.
- Label our own averages "calculated by us"; hide them until the backfill is complete.
- Store UTC, display the visitor's time zone.
- Fixtures contain made-up results and players. Never commit provider data.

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
