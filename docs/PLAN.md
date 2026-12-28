# NBA Community: build plan

Approved 2026-12-25. Changes to this plan are recorded in [DECISIONS.md](DECISIONS.md).

## Context

You want a free, non-commercial NBA fan site, built from an empty folder to a live deployment. During planning the product changed from a prediction game to a **stats and discussion platform**: scoreboard, league table, schedule, performance dashboard, statistics and leaderboards, with fan discussion around them.

**New definition of done:** on a phone and on a laptop, a new visitor can see the scoreboard, league table and stat leaders, open a game page with its box score, sign in, pick a favourite team, and comment in the game thread.

## Decisions so far

| Topic | Decision |
|---|---|
| Predictions, fantasy | Removed. Private leagues go to the backlog because they depended on predictions |
| Data source | **Highlightly only**, replacing BALLDONTLIE (amends hard constraint 4) |
| Design | Scorer's Table |
| Sign-in | Google + GitHub |
| Reading and moderation | Public to read, members post, auto-hide after 3 reports |
| Database | One Supabase project |

## Things in the brief that need correcting

1. **BALLDONTLIE's free plan has no player stats.** Highlightly does, and your `nba-app` has collected 2026-27 box scores with it since preseason.
2. **"Sync every 10 minutes" does not always fit in 100 requests a day.** On long game days (noon to 1 am) the interval stretches to about 15-20 minutes. The page always shows "Updated X minutes ago".
3. **Records come from the provider's standings**, so they need no "calculated by us" label. Player averages and leaders are our own calculation: they carry the label and stay hidden until every finished game's box score is loaded.
4. **Previews share the live database** because there is one project. Destructive tests run only in CI on a throwaway database.
5. **Free Supabase has no backups and pauses after a week of inactivity.** M5 includes a tested manual backup and restore.
6. **Vercel's terms limit Hobby to personal or non-commercial use** but do not define commercial. No ads, payments, sponsors or donation links.

## Architecture

```
Supabase Cron (every 10 min) -> Edge Function "sync" -> Highlightly API
                                      |
                                      v
                       Postgres (RLS on every table)
                                      |
        Next.js on Vercel: server components read, server actions write
                                      |
                 Browser (Realtime only on an open game thread, M4)
```

- Pages and browsers never call Highlightly. Its key lives only in Supabase function secrets.
- Public pages are cached for about 60 seconds to protect the 5 GB egress limit.
- Writes go through validated server actions, then database rules and rate limits.
- Without Supabase settings, the app runs on **made-up fixture data**, so no key is needed and no provider data enters the public repo.
- **Reused from `nba-app`:** the stat-name mapping, box score and standings shaping, and retry and quota logic (`scripts/sync.mjs`, `scripts/lib.mjs`), plus the data checks (`scripts/validate.mjs`). Rewritten in TypeScript with tests, for 30 teams instead of one.

## Data model

**Sports data** (written only by the sync, read only by the server; see DECISIONS.md, 2026-12-28)
- `teams`: name, abbreviation, conference, our own colours
- `players` -> `teams` (current team)
- `games` -> `teams` twice (home, away): UTC tip-off, status, phase, scores, quarter scores
- `player_game_stats` -> `games`, `players`, `teams`; one row per player per game
- `standings` -> `teams`; one row per team, season and phase
- `player_season_stats`: averages rebuilt after each sync; leaders read from here
- `sync_runs`, `sync_jobs`, `api_budget`: run log, box score queue, daily request count (private)

**Community**
- `profiles` (1:1 with the auth user) -> `teams` (favourite). Handle and display name only, never email
- `user_roles`: separate table, so members cannot promote themselves
- `threads`: belongs to exactly one game or one post
- `posts` -> `profiles`, optional `teams`
- `comments` -> `threads`, `profiles`, optional parent comment (one reply level)
- `reactions`: one per member per item and type
- `reports`: one per member per item; `blocks`: member to member
- `moderation_actions`: who did what, when and why
- `notifications` (M4)

Size: about 1,230 games x 20-25 players = roughly 30,000 stat rows a season, far below 500 MB.

## Page map

| Page | Content |
|---|---|
| `/` | Today's scoreboard, favourite team card, top five leaders, latest talk |
| `/schedule` | By day and team, in the visitor's time zone |
| `/games/[id]` | Score, quarters, box score, team comparison, thread |
| `/standings` | East, West and whole league |
| `/leaders` | Points, rebounds, assists, steals, blocks, shooting percentages |
| `/teams`, `/teams/[slug]` | Record, form, results, roster, **performance dashboard** |
| `/players`, `/players/[id]` | Averages, game log, trend |
| `/community`, `/community/[id]` | Posts and comments |
| `/u/[handle]`, `/settings` | Public profile; own settings and deletion |
| `/moderation` | Moderators only |
| `/about`, `/privacy`, `/terms` | Legal and data credit |

The dashboard uses native charts with your old Looker tabs: overview, shooting, rebounds, defence, field goals, threes, free throws. Salary cap goes to the backlog because no source has been identified.

## Sync design

| Use of the 100 daily requests | Cap |
|---|---|
| Scores during game windows | 45 |
| Box scores for finished games, with retries | 18 |
| Standings and upcoming schedule | 8 |
| Reserve, never used | 5 |
| Backfill of earlier games | what is left, about 24 |

- Cron wakes the function every 10 minutes. A database check decides whether a call is due and takes a lock, so runs never overlap.
- The interval is 10 minutes, or longer when the remaining score budget needs spreading. Outside game windows it checks twice a day.
- It trusts the provider's "requests remaining" header, stops at the reserve, and backs off on 429 and 5xx.
- All writes are upserts. Every run is logged in `sync_runs`, including failures.
- **Backfill:** roughly 450 regular-season games so far. About 1 week if it starts before score syncing, or about 3 weeks alongside it. So it starts early in M1.
- **First M1 task:** a few real calls to confirm the league-wide date query, page size and time zone behaviour. Your old app only queried one team, so this is not yet proven. If it fails, I stop and give you options.

## Security

- RLS on every table, tested in CI as visitor, member, other member and moderator.
- Rate limits enforced in the database. User content is always rendered as text.
- Auto-hide counts 3 different reporters whose accounts are at least 24 hours old, to limit abuse.
- Deleting an account removes the profile, reactions and text; replies by others stay under "deleted member".
- The Supabase secret key is server-only. CI scans for secrets.

## Design: Scorer's Table

- Navy `#121A30`, card `#1C2744`, amber `#FFB627`, coral `#FF7A66`, text `#F2F4F8`, muted `#A9B4CC`. All tested pairs are 6.8:1 or better (AA needs 4.5:1).
- Barlow Condensed for scores and headings, Inter for text, self-hosted. Tabular numbers in every table.
- Signature element: a scoreboard panel with quarter-by-quarter digits. Teams appear as initials in our own colours.
- 360 px first. Wide tables keep the player's name fixed while stats scroll.

## Milestones and acceptance criteria

**M0 Foundation:** repo, tools, app shell, tokens, CI, docs, wiki, first deployment
- [x] The app runs from a fresh clone with no keys
- [x] CI runs lint, type check, unit tests, build and a secret scan, and passes
- [x] The live URL loads at 360 px and laptop width with the unofficial-project footer
- [x] All project-memory files exist; `CLAUDE.md` is under 150 lines
- [x] `docs/FREE_PLAN_LIMITS.md` records dated limits and the card rule for each service

**M1 Accounts and data:** sign-in, profile, favourite team, sync, scoreboard, schedule, game page, league table
- [ ] Google and GitHub sign-in work on the live site, and a favourite team is saved
- [ ] The sync runs unattended for 48 hours and never exceeds the daily limit
- [ ] Simulated 429, timeout and overlapping runs are handled and logged
- [ ] Stored results match the provider's win-loss record for all 30 teams
- [ ] RLS tests pass for all four roles

**M2 Stats:** box scores, player pages, leaders, team dashboard
- [ ] Averages match hand-checked figures for 5 players
- [ ] Leaders stay hidden until the backfill is complete, then show the qualification rule
- [ ] Every chart has a text or table equivalent

**M3 Community:** posts, game threads, comments, reactions, reports, blocks, moderator queue
- [ ] A member can post, comment, react, report and block; a visitor can only read
- [ ] The third valid report hides an item, and a moderator can restore or remove it
- [ ] Script tags show as plain text, and rate limits hold when the UI is bypassed

**M4 Realtime:** live comments in game threads, in-app notifications
- [ ] A comment appears in a second browser within 3 seconds
- [ ] The thread falls back to refreshing when the 200-connection limit is reached

**M5 Launch:** accessibility, performance, SEO, privacy, terms, deletion, backup
- [ ] No serious axe issues, and the main journeys work by keyboard
- [ ] Lighthouse mobile scores of 90 or more on the home, game and standings pages
- [ ] Account deletion verified, and one backup restored successfully
- [ ] Highlightly's terms read by you and the outcome recorded

**Backlog:** predictions, private leagues, salary cap, player comparison, past seasons, other languages.

## Risks

| Risk | Response |
|---|---|
| Highlightly's terms are unread | You read them before M1 stores data. If storage or public display is not allowed, we stop |
| The old app's sync shares the key and uses about 40+ requests a day | Pause it before the backfill starts |
| A bad migration damages live data | Test in CI first, add-only changes, manual backup before each one, you approve the run |
| The provider changes or ends the free plan | Provider code sits in one module; our data stays in our database |
| You are the only moderator | Auto-hide, rate limits, blocking |

## Working method

- First commit on `main` holds only the README, `.gitignore` and docs. After that: a branch, a pull request, and you merge.
- `/wiki init nba-community --local` in M0; ingest official docs, compile, lint, and add lessons at each milestone.
- Each milestone ends with a report and stops for your "continue".

## What you do by hand

| When | Action |
|---|---|
| M0 | Sign in to GitHub when prompted. Create a Vercel account and import the repo; stop if it asks for a card |
| Before M1 | Read Highlightly's terms. Create the Supabase project. Create the Google and GitHub OAuth apps |
| M1 | Put the keys in `.env.local`, Vercel and Supabase secrets yourself. Pause the `nba-app` sync workflow |

## Verification

- **Every pull request (CI):** lint, type check, Vitest and build. From M1, also a throwaway Supabase with RLS tests, and Playwright at 360 px and 1280 px. Independent jobs run in parallel.
- **Every milestone:** I open the preview and walk each acceptance criterion at phone and laptop width, then report what was and was not verified.
- **Sync:** recorded responses with made-up values for unit tests, then `sync_runs` checked over 48 hours of real running.
