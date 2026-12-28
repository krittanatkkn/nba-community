# Status

Updated 2026-12-28. Live site: https://nba-community.vercel.app

## Done
- **M0 Foundation**, merged in pull request 1 and deployed. CI passes on `main`; all 10 browser tests pass against the live site at 360 px and 1280 px

## In progress
- Nothing. Waiting for the owner's "continue" to start M1 on `feat/m1-accounts-data`

## Next
1. Owner confirms that the current "Data Usage Rights" section matches docs/FREE_PLAN_LIMITS.md
2. Owner creates the GitHub OAuth app and pauses the earlier app's sync (Supabase project and Google sign-in were set up on 2026-12-28)
3. First M1 task: a few real Highlightly calls to prove the league-wide date query

## Known problems
- **Blocks M1 data:** the owner has not yet confirmed the current wording of Highlightly's terms
- The owner's earlier app shares the same daily request limit; pause its sync before the backfill
- `eslint-config-next` does not support TypeScript 7 yet, so TypeScript stays on 5.x
- npm reports peer dependency overrides for ESLint 10; lint runs correctly
- The wiki's lint tool needs Python. Links, sources and indexes were checked by script instead
