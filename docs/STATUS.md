# Status

Updated 2026-12-25. Live site: https://nba-community.vercel.app

## Done
- **M0 Foundation**, merged in pull request 1 and deployed. CI passes on `main`; all 10 browser tests pass against the live site at 360 px and 1280 px

## In progress
- Nothing. Waiting for the owner's "continue" to start M1 on `feat/m1-accounts-data`

## Next
1. Owner reads Highlightly's terms and confirms that storing and publicly displaying the data is allowed
2. Owner creates the Supabase project and the Google and GitHub OAuth apps, and pauses the earlier app's sync
3. First M1 task: a few real Highlightly calls to prove the league-wide date query

## Known problems
- **Blocks M1 data:** Highlightly's terms on storing and displaying data have not been read
- The owner's earlier app shares the same daily request limit; pause its sync before the backfill
- `eslint-config-next` does not support TypeScript 7 yet, so TypeScript stays on 5.x
- npm reports peer dependency overrides for ESLint 10; lint runs correctly
- The wiki's lint tool needs Python. Links, sources and indexes were checked by script instead
