---
title: "Free plan limits"
category: concept
sources:
  - raw/articles/2026-12-25-supabase-realtime-limits.md
  - raw/articles/2026-12-25-supabase-function-limits.md
  - raw/articles/2026-12-25-vercel-hobby.md
  - raw/articles/2026-12-25-vercel-limits.md
  - raw/articles/2026-12-25-github-actions-billing.md
  - raw/articles/2026-12-25-next-vitest.md
created: 2026-12-25
updated: 2026-12-25
tags: [limits, vercel, supabase, github]
aliases: []
confidence: medium
volatility: hot
summary: "Which free-plan quotas could affect the app, and how the design stays inside them."
---

# Free plan limits

> Current figures are kept in one place, [docs/FREE_PLAN_LIMITS.md](../../../docs/FREE_PLAN_LIMITS.md). This article explains which ones matter and why.

## The limits most likely to affect us

1. **Highlightly: 100 requests a day.** The tightest limit. It sets the score interval and the backfill speed.
2. **Supabase realtime: 200 connections.** Connect only on an open game thread, and refresh on a timer when refused.
3. **Supabase egress: 5 GB.** Cache public pages.
4. **Supabase pausing: 1 week without activity.** Check the project if traffic stops in the off-season.
5. **Vercel Hobby: non-commercial use.** No ads, payments or donations.

## Not a concern

GitHub Actions is free on standard runners for public repositories. Making the repo private would bring a monthly limit.

## Tool versions

Vitest needs a newer Node.js than Next.js does, so the project follows Vitest's requirement.

## See Also

- [[data-sync|Data sync]] ([Data sync](data-sync.md)): how the request budget is used

## Sources

- [Realtime limits](https://supabase.com/docs/guides/realtime/limits), [Edge Functions limits](https://supabase.com/docs/guides/functions/limits)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Vercel limits](https://vercel.com/docs/limits)
- [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- [Next.js with Vitest](https://nextjs.org/docs/app/guides/testing/vitest)
