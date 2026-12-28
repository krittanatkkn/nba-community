---
title: "Lessons learned"
category: concept
compiled-from: conversation
created: 2026-12-25
updated: 2026-12-28
tags: [lessons]
aliases: []
confidence: high
volatility: warm
summary: "What went wrong or surprised us at each milestone, and what to do next time."
---

# Lessons learned

> One short list per milestone. Add to it before the milestone is closed.

## M0 Foundation

- **Check what the data plan includes before designing features.** The first provider's free plan had no player statistics, which changed the plan.
- **Look for earlier work.** The owner's previous app already had a working free source.
- **Newest is not always compatible.** TypeScript 7 was current, but the Next.js lint rules did not support it.
- **Use invented teams in sample data.** Fake scores for real teams could be mistaken for results.
- **Read warnings inside examples.** Supabase's scheduling example sends the secret key and warns about it on the same page.
- **Test the deployed site with the same suite as the local build.** It takes under a minute.

## M1 Accounts and data (code complete, live check pending)

- **An embedded Postgres gives fast database feedback without Docker.** PGlite with pgTAP ran the migrations and tests in seconds. CI still runs them on a real Supabase.
- **Give each request budget its own stop.** At first, one spent budget stopped the whole run, so a full backfill would have blocked box scores of recent games.
- **Next.js keeps the previous page hidden in the document after a link is followed.** Browser tests must match visible elements only.
- **Deploy tables before the site gets its keys.** Pages are built from the database, so a missing table fails the build.
- **Some networks block the database ports.** `supabase db push` then hangs without an error. `supabase db query --remote` works over HTTPS, so migrations are bundled into one transaction.

## See Also

- [[data-sync|Data sync]] ([Data sync](data-sync.md)): the token rule that came from the Supabase warning
