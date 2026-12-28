# Status

Updated 2026-12-28. Live site: https://nba-community.vercel.app

## Done
- **M0 Foundation**, merged in pull request 1 and deployed

## In progress
- **M1 Accounts and data**, on `feat/m1-accounts-data`. The code is written and tested. The live tables, the 10-minute schedule and the sync function were deployed on 2026-12-28; the sync waits for its secrets

| M1 acceptance criterion | State |
|---|---|
| Google and GitHub sign-in work on the live site, and a favourite team is saved | Saving a team is tested in CI with a password test user. Real Google and GitHub sign-in not tested |
| The sync runs unattended for 48 hours and never exceeds the daily limit | Not started. The limit itself is tested in the database |
| Simulated 429, timeout and overlapping runs are handled and logged | Tested |
| Stored results match the provider's win-loss record for all 30 teams | Not started. Needs real data |
| RLS tests pass for all four roles | Tested in CI on a real Supabase |

## Next
1. Owner adds the sync secrets ([SETUP.md](SETUP.md), step 3), then the website keys (step 4)
2. Read the first `sync_runs` rows. They show whether Highlightly's league-wide `date` query, page size and time zone work as expected. If they don't, stop and choose another approach
3. Watch the sync for 48 hours and compare all 30 records
4. Open and merge the M1 pull request, then test sign-in on the live site

## Known problems
- **Not proven:** the league-wide `date` query. The earlier app only asked for one team
- The owner's earlier app shares the 100 daily requests. It must stay on one run a day; each manual run costs at least 4 more
- The box score backfill gets 12 requests a day, so about 450 earlier games take five to six weeks
- The site shows sample data until its keys are set. Set them only after the tables exist, or the build fails
- `eslint-config-next` does not support TypeScript 7 yet, so TypeScript stays on 5.x
- npm reports peer dependency overrides for ESLint 10; lint runs correctly
- The wiki's lint tool needs Python. Links and indexes are checked by script instead
