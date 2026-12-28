# Connect the live services

One-time steps for the owner. Do them in this order: the site must not get its keys before the tables exist.
Never paste a key, token or password into a chat, an issue or a file in this repository.

## 1. Sign-in providers

1. GitHub: [Settings, Developer settings, OAuth Apps, New OAuth app](https://github.com/settings/applications/new).
   Homepage: `https://nba-community.vercel.app`. Callback URL: copy it from Supabase, Authentication, Sign In / Providers, GitHub.
   Copy the client ID and a new client secret into that same Supabase page and turn GitHub on.
2. Supabase, Authentication, Sign In / Providers: turn the **Email** provider off. The site signs in with Google and GitHub only.
3. Supabase, Authentication, URL Configuration:
   - Site URL: `https://nba-community.vercel.app`
   - Redirect URLs: `https://nba-community.vercel.app/**` and `http://localhost:3000/**`

## 2. Database tables and sync function

Done on 2026-12-28. Repeat only for new migrations or sync changes.

Sign the Supabase CLI in once (it opens a browser):

```
npx supabase login
```

Then, after reviewing the files in `supabase/migrations`:

```
npx supabase link
npx supabase db push --remote
npx supabase functions deploy sync --use-api --remote
```

`db push` hangs on networks that block the database ports. There, apply the new versions over HTTPS instead:

```
node scripts/bundle-migrations.mjs VERSION > pending.sql
npx supabase db query --remote --file pending.sql
```

## 3. Sync secrets

1. The 100 daily requests are shared by every app on the same Highlightly key. This app uses at most 87, so keep any other app to 8 or fewer.
2. In the Supabase SQL Editor, run this with your own project URL. It creates a random token that can only start a sync:

   ```sql
   select vault.create_secret(gen_random_uuid()::text || gen_random_uuid()::text, 'sync_token');
   select vault.create_secret('https://YOUR-PROJECT.supabase.co', 'project_url');
   ```

3. Open Integrations, Vault, and reveal `sync_token` to copy it.
4. In Edge Functions, Secrets, add `SYNC_TOKEN` (the copied value) and `HIGHLIGHTLY_API_KEY`.

The sync starts by itself within 10 minutes. To check it, run this in the SQL Editor:

```sql
select started_at, status, requests, summary, error from sync_runs order by id desc limit 10;
```

## 4. Website keys

In Vercel, Settings, Environment Variables, add these for Production and Preview, then redeploy:

| Name | Where to find it in Supabase (Settings, API Keys) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `SUPABASE_SECRET_KEY` | Secret key. Mark it as sensitive |

## 5. Moderator role

Sign in on the live site once, then run this with your own handle:

```sql
insert into user_roles (user_id, role) select id, 'moderator' from profiles where handle = 'YOUR_HANDLE';
```
