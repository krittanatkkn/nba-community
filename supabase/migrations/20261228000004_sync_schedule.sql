-- Starts the sync function every 10 minutes. The function decides whether work is due.
-- Vault holds two values, set by hand: project_url and sync_token.
-- The token can only start a sync. Do not use the Supabase secret key here:
-- pg_net stores request headers in a table other database logins can read.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create function private.start_sync() returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  project_url text;
  sync_token text;
begin
  select decrypted_secret into project_url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into sync_token from vault.decrypted_secrets where name = 'sync_token';
  if project_url is null or sync_token is null then
    raise notice 'Sync is not configured yet';
    return;
  end if;
  perform net.http_post(
    url := project_url || '/functions/v1/sync',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sync-token', sync_token),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  );
end
$$;
revoke execute on function private.start_sync() from public, anon, authenticated;

select cron.schedule('start-sync', '*/10 * * * *', 'select private.start_sync()');
