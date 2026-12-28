begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(40);

-- Four people: a visitor (anon), a member, another member, a moderator.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'member@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'other@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'moderator@example.test');
insert into public.user_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000000c', 'moderator');
insert into public.teams (id, name, short_name, abbreviation) values
  (1, 'Harbor Lights', 'Lights', 'HL'), (2, 'Summit Rams', 'Rams', 'SR');
insert into public.sync_runs (status) values ('ok');

select is(
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity),
  0::bigint, 'every public table has row level security on');

select is((select count(*) from public.profiles), 3::bigint, 'each new user gets a profile');
select ok(
  not exists (select 1 from public.profiles where handle ~ 'member|other|moderator'),
  'handles are not taken from the email address');

-- Sports and sync tables are closed to the public API for everyone.
select ok(
  not has_table_privilege(r, format('public.%I', t), 'select, insert, update, delete'),
  format('%s has no access to %s', r, t))
from unnest(array['anon', 'authenticated']) r,
     unnest(array['teams', 'players', 'games', 'standings', 'player_game_stats',
                  'season_phases', 'sync_state', 'api_usage', 'sync_jobs']) t;

select ok(
  not has_function_privilege(r, f, 'execute'), format('%s cannot call %s', r, f))
from unnest(array['anon', 'authenticated']) r,
     unnest(array['public.begin_sync()', 'public.use_api_request(text)',
                  'private.start_sync()']) f;

-- Visitor
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*) from public.profiles), 3::bigint, 'visitor can read profiles');
select throws_ok($$update public.profiles set display_name = 'x'$$, '42501', null, 'visitor cannot edit profiles');
select throws_ok($$select * from public.user_roles$$, '42501', null, 'visitor cannot read roles');
select throws_ok($$select * from public.sync_runs$$, '42501', null, 'visitor cannot read the sync log');

-- Member
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000000a"}';
update public.profiles set display_name = 'Member', favourite_team_id = 1;
select is((select count(*) from public.profiles where display_name = 'Member'), 1::bigint,
  'an update without a filter changes only the member''s own profile');
select throws_ok(
  $$update public.profiles set id = gen_random_uuid()$$, '42501', null, 'member cannot change a profile id');
select throws_ok(
  $$insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'moderator')$$,
  '42501', null, 'member cannot become a moderator');
select throws_ok(
  $$update public.profiles set handle = 'Bad Handle!' where id = auth.uid()$$, '23514', null, 'bad handles are refused');
select is((select count(*) from public.user_roles), 0::bigint, 'member cannot see who the moderators are');
select is((select count(*) from public.sync_runs), 0::bigint, 'member cannot read the sync log');

-- Another member
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000000b"}';
update public.profiles set display_name = 'Hacked' where id = '00000000-0000-0000-0000-00000000000a';
select is(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Member', 'a member cannot edit someone else''s profile');
select is(
  (select favourite_team_id from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  null::bigint, 'another member''s favourite team is untouched');

-- Moderator
set local request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-00000000000c"}';
select is((select count(*) from public.sync_runs), 1::bigint, 'moderator can read the sync log');

select * from finish();
rollback;
