begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

set local role service_role;

-- Lock
create temporary table run as select public.begin_sync() as state;
select isnt((select state from run), null, 'the first run gets the lock');
select is(public.begin_sync(), null, 'an overlapping run is refused');
select is((select (state ->> 'scores_left')::int from run), 45, 'the run is told its score budget');
select public.finish_sync((select (state ->> 'run_id')::bigint from run), 'ok', 3, '{"games": 2}');
select is((select status from public.sync_runs order by id desc limit 1), 'ok', 'the run is logged');
select isnt(public.begin_sync(), null, 'the lock is free after a run finishes');

update public.sync_state set locked_until = now() - interval '1 second' where only_row;
select isnt(public.begin_sync(), null, 'an expired lock can be taken');
select is((select count(*) from public.sync_runs where status = 'failed'), 1::bigint,
  'a run that never reported back is marked as failed');

-- Budget
select is(
  (select count(*) from generate_series(1, 30) where public.use_api_request('box_score')),
  18::bigint, 'a purpose stops at its own limit');
update public.api_limits set daily_limit = 500 where purpose = 'backfill';
select is(
  (select count(*) from generate_series(1, 200) where public.use_api_request('backfill')),
  69::bigint, 'the daily total stops at 87 even if a limit is set too high');
select is(public.use_api_request('scores'), false, 'nothing is left for other purposes');

delete from public.api_usage where day is not null;
update public.sync_state set provider_remaining = 5, provider_checked_at = now() where only_row;
select is(public.use_api_request('scores'), false, 'the provider''s own count stops us at the reserve');
update public.sync_state set provider_checked_at = now() - interval '2 hours' where only_row;
select is(public.use_api_request('scores'), true, 'an old count does not block us forever');

-- Box score queue
insert into public.teams (id, name, short_name, abbreviation) values
  (1, 'Harbor Lights', 'Lights', 'HL'), (2, 'Summit Rams', 'Rams', 'SR');
insert into public.games (id, season, tip_off, status, home_team_id, away_team_id, home_score, away_score) values
  (10, 2027, now() - interval '3 hours', 'in_progress', 1, 2, 50, 48),
  (11, 2027, now() - interval '30 days', 'final', 2, 1, 99, 98);
select is((select count(*) from public.sync_jobs), 1::bigint, 'only finished games are queued');
select is((select purpose from public.sync_jobs where ref = 11), 'backfill', 'old games go to the backfill');
update public.games set status = 'final' where id = 10;
select is((select purpose from public.sync_jobs where ref = 10), 'box_score', 'a game is queued when it ends');
update public.games set status = 'final', home_score = 51 where id = 10;
select is((select count(*) from public.sync_jobs), 2::bigint, 'a corrected score does not queue it twice');
select throws_ok(
  $$insert into public.games (id, season, tip_off, status, home_team_id, away_team_id) values (12, 2027, now(), 'final', 1, 2)$$,
  '23514', null, 'a final game must have a score');

select * from finish();
rollback;
