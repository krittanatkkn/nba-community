# Status

Updated 2026-12-25.

## Done
- Plan approved, repo and project docs created
- M0 app shell: scoreboard with invented sample data, About page, loading, error and not-found states
- Lint, type check, unit tests, build and browser tests pass locally at 360 px and 1280 px
- CI workflow and research wiki written

## In progress
- M0: first CI run on the pull request, then the first Vercel deployment

## Next
1. Owner merges the M0 pull request and imports the repo into Vercel
2. Check the live URL against the M0 acceptance criteria
3. Before M1: owner reads Highlightly's terms, creates the Supabase project and the two OAuth apps

## Known problems
- **Blocks M1 data:** Highlightly's terms on storing and displaying data have not been read
- The owner's earlier app shares the same daily request limit; pause its sync before the backfill
- `eslint-config-next` does not support TypeScript 7 yet, so TypeScript stays on 5.x
- npm reports peer dependency overrides for ESLint 10; lint runs correctly
- The wiki's lint tool needs Python. Links, sources and indexes were checked by script instead
