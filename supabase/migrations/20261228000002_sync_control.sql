-- Lock, request budget, queue and log for the scheduled sync.

create table public.sync_state (
  only_row boolean primary key default true check (only_row),
  locked_until timestamptz not null default '-infinity',
  last_scores_at timestamptz,
  last_schedule_at timestamptz,
  last_standings_at timestamptz,
  last_season_load_at timestamptz,
  -- What the provider last said it had left, and when.
  provider_remaining integer,
  provider_checked_at timestamptz
);
insert into public.sync_state default values;

-- Daily limits per purpose. They add up to 87. Of the other 13, the owner's
-- earlier app uses up to 8 (it shares the API key) and 5 are never used.
create table public.api_limits (
  purpose text primary key,
  daily_limit integer not null check (daily_limit >= 0)
);
insert into public.api_limits (purpose, daily_limit)
values ('scores', 45), ('box_score', 18), ('tables', 12), ('backfill', 12);

create table public.api_usage (
  day date not null,
  purpose text not null references public.api_limits (purpose),
  used integer not null default 0,
  primary key (day, purpose)
);

create table public.sync_runs (
  id bigint generated always as identity primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null default 'running' check (status in ('running', 'ok', 'partial', 'failed')),
  requests integer not null default 0,
  summary jsonb not null default '{}',
  error text
);
create index sync_runs_started_at_idx on public.sync_runs (started_at desc);

create table public.sync_jobs (
  kind text not null check (kind in ('box_score', 'season_page')),
  -- A game id, or a page offset within the season.
  ref bigint not null,
  purpose text not null references public.api_limits (purpose),
  attempts integer not null default 0,
  run_after timestamptz not null default now(),
  done_at timestamptz,
  last_error text,
  primary key (kind, ref)
);
create index sync_jobs_pending_idx on public.sync_jobs (run_after) where done_at is null;

-- A finished game needs its box score. Recent games come before the backfill.
create function public.queue_box_score() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into public.sync_jobs (kind, ref, purpose)
  values (
    'box_score',
    new.id,
    case when new.tip_off > now() - interval '3 days' then 'box_score' else 'backfill' end
  )
  on conflict (kind, ref) do nothing;
  return null;
end
$$;

create trigger games_queue_box_score_insert
after insert on public.games
for each row when (new.status = 'final')
execute function public.queue_box_score();

create trigger games_queue_box_score_update
after update of status on public.games
for each row when (new.status = 'final' and old.status is distinct from 'final')
execute function public.queue_box_score();

-- Takes the lock and opens a log entry. Returns null when another run holds it.
create function public.begin_sync() returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  state public.sync_state;
  run_id bigint;
begin
  update public.sync_state
  set locked_until = now() + interval '4 minutes'
  where locked_until < now()
  returning * into state;
  if not found then
    return null;
  end if;

  update public.sync_runs
  set status = 'failed', finished_at = now(), error = 'The run stopped without reporting back'
  where status = 'running';

  insert into public.sync_runs default values returning id into run_id;

  return to_jsonb(state) || jsonb_build_object(
    'run_id', run_id,
    'scores_left', (
      select l.daily_limit - coalesce(u.used, 0)
      from public.api_limits l
      left join public.api_usage u
        on u.purpose = l.purpose and u.day = (now() at time zone 'utc')::date
      where l.purpose = 'scores'
    )
  );
end
$$;

-- Counts one request before it is sent. Returns false when the budget is spent.
create function public.use_api_request(p_purpose text) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
  allowed boolean;
begin
  if exists (
    select 1 from public.sync_state
    where provider_remaining <= 5 and provider_checked_at > now() - interval '1 hour'
  ) then
    return false;
  end if;

  insert into public.api_usage (day, purpose) values (today, p_purpose)
  on conflict (day, purpose) do nothing;

  update public.api_usage u
  set used = u.used + 1
  from public.api_limits l
  where u.day = today
    and u.purpose = p_purpose
    and l.purpose = u.purpose
    and u.used < l.daily_limit
    -- Raising one limit by mistake must still not break the daily total.
    and (select sum(t.used) from public.api_usage t where t.day = today) < 87
  returning true into allowed;

  return coalesce(allowed, false);
end
$$;

create function public.finish_sync(
  p_run_id bigint,
  p_status text,
  p_requests integer,
  p_summary jsonb,
  p_error text default null
) returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.sync_runs
  set status = p_status, finished_at = now(), requests = p_requests,
      summary = p_summary, error = left(p_error, 2000)
  where id = p_run_id and status = 'running';
  -- A run that lost its lock must not release someone else's.
  if found then
    update public.sync_state set locked_until = '-infinity' where only_row;
  end if;
  delete from public.sync_runs where started_at < now() - interval '90 days';
end
$$;

do $$
declare
  t text;
begin
  foreach t in array array['sync_state', 'api_limits', 'api_usage', 'sync_runs', 'sync_jobs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end
$$;

revoke execute on function
  public.queue_box_score(),
  public.begin_sync(),
  public.use_api_request(text),
  public.finish_sync(bigint, text, integer, jsonb, text)
from public, anon, authenticated;
grant execute on function
  public.begin_sync(),
  public.use_api_request(text),
  public.finish_sync(bigint, text, integer, jsonb, text)
to service_role;
