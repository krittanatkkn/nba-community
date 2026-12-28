---
title: "Database security"
category: concept
sources:
  - raw/articles/2026-12-25-supabase-rls.md
  - raw/articles/2026-12-25-supabase-api-keys.md
  - raw/articles/2026-12-25-supabase-testing.md
  - raw/articles/2026-12-25-supabase-auth-ssr.md
  - raw/articles/2026-12-25-next-data-security.md
  - raw/articles/2026-12-28-supabase-nextjs-auth.md
  - raw/articles/2026-12-28-supabase-oauth-github.md
  - raw/articles/2026-12-28-supabase-pgtap.md
  - raw/articles/2026-12-28-supabase-github-action.md
created: 2026-12-25
updated: 2026-12-28
tags: [security, supabase]
aliases: []
confidence: high
volatility: warm
summary: "Rules for keys, Row Level Security policies, views, privileged functions and tests."
---

# Database security

> Row Level Security is the real boundary, because anyone can use the publishable key. Views and privileged functions are the two easy ways to bypass it by accident.

## Keys

- **Publishable** (`sb_publishable_...`): safe in the browser. It reaches only what policies allow.
- **Secret** (`sb_secret_...`): bypasses Row Level Security. Server only.
- The older `anon` and `service_role` keys are being retired in early 2027. **We do not use them.**

## Policy checklist

1. Enable Row Level Security in the same migration that creates the table.
2. Write one policy per operation and name the role with `to`.
3. Update policies need both `using` (the old row) and `with check` (the new row).
4. Write `(select auth.uid())`, so Postgres evaluates it once per query and not once per row.
5. Index the columns that policies filter on.

## Two traps

- **Views bypass policies by default.** Create them with `security_invoker = true`.
- **`security definer` functions run as their creator.** Keep them out of exposed schemas and set `search_path = ''`.

Checking a role table from a policy needs such a function, otherwise policies can call each other in a loop.

## Server code

Server Actions can be called directly, without the page. Each one must check the session, validate its input and return only what the page needs.

Read the session with `getClaims()`, which verifies the token. `getSession()` trusts the cookie, and anyone can forge a cookie. `src/proxy.ts` refreshes the session on each request.

## Testing

pgTAP tests run with `supabase test db`. We run them in CI as a visitor, a member, another member and a moderator.

## See Also

- [[data-sync|Data sync]] ([Data sync](data-sync.md)): avoiding the secret key in scheduled calls
- [[community-moderation|Community moderation]] ([Community moderation](community-moderation.md)): rules these policies enforce

## Sources

- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security): policies, views, functions
- [API keys](https://supabase.com/docs/guides/api/api-keys): key types and retirement
- [Testing your database](https://supabase.com/docs/guides/database/testing): pgTAP
- [Server-side auth](https://supabase.com/docs/guides/auth/server-side/creating-a-client): clients for server rendering
- [Next.js sign-in](https://supabase.com/docs/guides/auth/server-side/nextjs) and [GitHub sign-in](https://supabase.com/docs/guides/auth/social-login/auth-github): session refresh and code exchange
- [pgTAP](https://supabase.com/docs/guides/database/extensions/pgtap) and [tests in CI](https://supabase.com/docs/guides/deployment/ci/testing): database tests
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security): server action checks
