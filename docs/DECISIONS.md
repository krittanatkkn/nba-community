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
| 2026-12-25 | Sample data uses invented teams, not real ones | A sample score on the public site could be mistaken for a real result | Real team names with fake scores |
| 2026-12-25 | The sync is started with a single-purpose token, not the Supabase secret key | `pg_net` can expose the request to other database roles. See the wiki article [Data sync](../.wiki/wiki/concepts/data-sync.md) | Supabase's example, which sends the secret key |
| 2026-12-25 | Publishable and secret Supabase keys only | Legacy `anon` and `service_role` keys are retired in early 2027 | Legacy keys |
| 2026-12-25 | Fonts come from npm packages and are served by the site | No visitor requests to a font host, and builds don't depend on one | Google Fonts |
| 2026-12-25 | CI actions are pinned to exact commits | A changed tag cannot alter our CI | Version tags |
| 2026-12-28 | Sports tables are not readable through Supabase's public Data API. The server reads them and sends finished pages; changes the plan's "public read" for sports data | Highlightly's terms, as quoted in a search extract, forbid offering its data through our own API, feed, export or dataset. A table readable with the publishable key would be one | Public read policies on sports tables |
| 2026-12-28 | Highlightly data may be stored and shown on the site | The owner read the current terms and confirmed that they allow it | Stopping before M1 |
| 2026-12-28 | Each kind of request has its own daily limit: scores 45, box scores 18, tables 12, backfill 12. The database counts them and stops at 87 in total | A long backfill can never use up the requests that live scores need | One shared counter |
| 2026-12-28 | Pages and favourite teams use the US game day, which ends at 6 am Eastern. Times are shown in the visitor's own zone | Games are organised by US day, and late games end after midnight | The visitor's calendar day |
| 2026-12-28 | New members get a random handle and the name "New fan" | Nothing is copied from an email address or a provider account | Using the Google or GitHub name |
| 2026-12-28 | CI runs on every branch push | Database tests need a real Supabase, which runs only in CI, before a pull request exists | Pull requests only |
| 2026-12-28 | Box scores are stored from M1 but shown in M2 | The backfill takes weeks, so it starts early | Starting the backfill in M2 |
| 2026-12-28 | The earlier app keeps running, once a day, beside this one. This app's daily maximum drops from 95 to 87 | The owner wants to compare both while this one proves itself, and they share 100 requests | Pausing the earlier app |
