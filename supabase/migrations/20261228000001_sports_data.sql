-- Sports data. Written by the sync and read by our server only.
-- The provider's terms forbid redistributing its data, so the public Data API
-- must never reach these tables: RLS is on, there are no policies, and
-- anon/authenticated hold no privileges.

create table public.teams (
  id bigint primary key,
  name text not null,
  short_name text not null,
  abbreviation text not null,
  -- Null for exhibition opponents, which never appear in the standings.
  conference text check (conference in ('EAST', 'WEST')),
  updated_at timestamptz not null default now()
);

create table public.players (
  id bigint primary key,
  name text not null,
  jersey text,
  team_id bigint references public.teams (id),
  updated_at timestamptz not null default now()
);
create index players_team_id_idx on public.players (team_id);

create table public.season_phases (
  season integer not null,
  phase text not null check (phase in ('preseason', 'regular', 'playoffs')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  primary key (season, phase),
  check (ends_at > starts_at)
);

create table public.games (
  id bigint primary key,
  season integer not null,
  tip_off timestamptz not null,
  status text not null check (status in ('scheduled', 'in_progress', 'final', 'postponed', 'canceled')),
  home_team_id bigint not null references public.teams (id),
  away_team_id bigint not null references public.teams (id),
  home_score integer check (home_score >= 0),
  away_score integer check (away_score >= 0),
  home_periods integer[] not null default '{}',
  away_periods integer[] not null default '{}',
  updated_at timestamptz not null default now(),
  check (home_team_id <> away_team_id),
  check (status <> 'final' or (home_score is not null and away_score is not null))
);
create index games_tip_off_idx on public.games (tip_off);
create index games_home_team_id_idx on public.games (home_team_id, tip_off);
create index games_away_team_id_idx on public.games (away_team_id, tip_off);

create table public.standings (
  season integer not null,
  phase text not null check (phase in ('preseason', 'regular', 'playoffs')),
  team_id bigint not null references public.teams (id),
  conference text not null check (conference in ('EAST', 'WEST')),
  position integer not null,
  wins integer not null check (wins >= 0),
  losses integer not null check (losses >= 0),
  win_pct numeric(5, 3),
  games_back text,
  streak text,
  home_record text,
  road_record text,
  last_ten text,
  points_for numeric(7, 1),
  points_against numeric(7, 1),
  updated_at timestamptz not null default now(),
  primary key (season, phase, team_id)
);
create index standings_team_id_idx on public.standings (team_id);

create table public.player_game_stats (
  game_id bigint not null references public.games (id) on delete cascade,
  player_id bigint not null references public.players (id),
  team_id bigint not null references public.teams (id),
  minutes integer not null,
  points integer not null,
  field_goals_made integer not null,
  field_goals_attempted integer not null,
  threes_made integer not null,
  threes_attempted integer not null,
  free_throws_made integer not null,
  free_throws_attempted integer not null,
  offensive_rebounds integer not null,
  defensive_rebounds integer not null,
  rebounds integer not null,
  assists integer not null,
  steals integer not null,
  blocks integer not null,
  turnovers integer not null,
  fouls integer not null,
  plus_minus integer not null,
  updated_at timestamptz not null default now(),
  primary key (game_id, player_id)
);
create index player_game_stats_player_id_idx on public.player_game_stats (player_id);
create index player_game_stats_team_id_idx on public.player_game_stats (team_id);

do $$
declare
  t text;
begin
  foreach t in array array[
    'teams', 'players', 'season_phases', 'games', 'standings', 'player_game_stats'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end
$$;
