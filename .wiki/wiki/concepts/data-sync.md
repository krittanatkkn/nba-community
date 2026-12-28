---
title: "Data sync"
category: concept
sources:
  - raw/articles/2026-12-25-supabase-cron.md
  - raw/articles/2026-12-25-supabase-schedule-functions.md
  - raw/articles/2026-12-25-supabase-function-limits.md
  - raw/articles/2026-12-28-supabase-functions-auth.md
  - raw/articles/2026-12-25-next-caching.md
  - raw/articles/2026-12-25-next-installation.md
created: 2026-12-25
updated: 2026-12-28
tags: [sync, supabase]
aliases: []
confidence: high
volatility: warm
summary: "How a scheduled Edge Function should copy provider data into Postgres within free limits."
---

# Data sync

> Postgres schedules the job, an Edge Function fetches the data, and pages read only from Postgres. The free plan's 150-second limit and the provider's daily quota shape the design.

## How the schedule works

`pg_cron` runs SQL on a schedule, and `pg_net` lets that SQL make an HTTP request to an Edge Function. Values the job needs are stored in Supabase Vault.

## Limits that shape the job

| Limit | Free plan | Effect on us |
|---|---|---|
| Duration | 150 seconds | Fetch a small batch per run and queue the rest |
| CPU time | 2 seconds | Keep shaping simple; waiting on the network does not count |
| Memory | 256 MB | Not a concern for our sizes |

## Rule: use a single-purpose token

Supabase's example sends the project's secret key with the request. The same page warns that `pg_net` writes that key to a queue table that other database login roles can read. The secret key bypasses Row Level Security, so exposure would be serious.

**We send a random token that only starts the sync.** The function compares it with its own copy. A leaked token could trigger a sync, but the database lock and daily budget limit the damage.

Such a function needs `verify_jwt = false` in the Supabase config, because the caller is not a signed-in user. The function must then check the token itself before doing anything else.

## Caching pages

Next.js can cache data with `use cache` and an explicit `cacheLife`. Short lifetimes on public pages reduce database traffic between syncs.

## See Also

- [[database-security|Database security]] ([Database security](database-security.md)): why the secret key matters
- [[free-plan-limits|Free plan limits]] ([Free plan limits](free-plan-limits.md)): the quotas behind this design

## Sources

- [Supabase Cron](https://supabase.com/docs/guides/cron): scheduling
- [Scheduling Edge Functions](https://supabase.com/docs/guides/functions/schedule-functions): the pattern and the key warning
- [Edge Functions limits](https://supabase.com/docs/guides/functions/limits): duration, CPU, memory
- [Edge Function auth](https://supabase.com/docs/guides/functions/auth): `verify_jwt` and environment variables
- [Next.js caching](https://nextjs.org/docs/app/getting-started/caching): cache lifetimes
- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation): requirements
