# Decisions

| Date | Decision | Reason | Options rejected |
|---|---|---|---|
| 2026-12-25 | Stats and discussion platform, no predictions | Owner's product direction | Prediction game, fantasy |
| 2026-12-25 | Highlightly is the only data source; amends the original BALLDONTLIE-only rule | Its free plan covers player box scores and standings, and the owner's earlier app already uses it this season | BALLDONTLIE free (no player stats), BALLDONTLIE paid (breaks the free-only rule), two sources (game matching adds complexity), API-Sports (current-season access not confirmed) |
| 2026-12-25 | "Scorer's Table" visual direction | Numbers are the hero | "Hardwood" (light maple and court green) |
| 2026-12-25 | Google and GitHub sign-in | Owner's choice. Supabase's built-in email sends 2 messages an hour, to team members only | Email links, Discord |
| 2026-12-25 | One Supabase project | Owner's choice | Separate development project, local Docker |
| 2026-12-25 | Destructive and security tests run only in CI on a throwaway database | There is one live database | Testing against the live project |
| 2026-12-25 | Discussions are public to read; 3 valid reports auto-hide an item | One moderator cannot watch all day | Manual review only, members-only reading |
| 2026-12-25 | Fixtures use made-up teams' results and players | The repo is public and the provider's terms have not been read yet | Committing real provider responses |
