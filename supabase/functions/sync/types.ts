export type Purpose = "scores" | "box_score" | "tables" | "backfill";
export type Phase = "preseason" | "regular" | "playoffs";
export type GameStatus = "scheduled" | "in_progress" | "final" | "postponed" | "canceled";

export interface TeamRow {
  id: number;
  name: string;
  short_name: string;
  abbreviation: string;
}

export interface GameRow {
  id: number;
  season: number;
  tip_off: string;
  status: GameStatus;
  home_team_id: number;
  away_team_id: number;
  home_score: number | null;
  away_score: number | null;
  home_periods: number[];
  away_periods: number[];
  updated_at: string;
}

export interface PhaseRow {
  season: number;
  phase: Phase;
  starts_at: string;
  ends_at: string;
}

export interface StandingRow {
  season: number;
  phase: Phase;
  team_id: number;
  conference: "EAST" | "WEST";
  position: number;
  wins: number;
  losses: number;
  win_pct: number | null;
  games_back: string | null;
  streak: string | null;
  home_record: string | null;
  road_record: string | null;
  last_ten: string | null;
  points_for: number | null;
  points_against: number | null;
  updated_at: string;
}

export interface PlayerRow {
  id: number;
  name: string;
  jersey: string | null;
  updated_at: string;
}

export type StatRow = { game_id: number; player_id: number; team_id: number; updated_at: string } & Record<
  StatKey,
  number
>;

export type StatKey =
  | "minutes"
  | "points"
  | "field_goals_made"
  | "field_goals_attempted"
  | "threes_made"
  | "threes_attempted"
  | "free_throws_made"
  | "free_throws_attempted"
  | "offensive_rebounds"
  | "defensive_rebounds"
  | "rebounds"
  | "assists"
  | "steals"
  | "blocks"
  | "turnovers"
  | "fouls"
  | "plus_minus";

export interface SyncState {
  run_id: number;
  scores_left: number;
  last_scores_at: string | null;
  last_schedule_at: string | null;
  last_standings_at: string | null;
  last_season_load_at: string | null;
}

export type SyncMarks = Partial<
  Pick<SyncState, "last_scores_at" | "last_schedule_at" | "last_standings_at" | "last_season_load_at">
>;

export interface Job {
  kind: "box_score" | "season_page";
  ref: number;
  purpose: Purpose;
  attempts: number;
}

/** Everything the sync needs from the database. Tests use an in-memory version. */
export interface Store {
  begin(): Promise<SyncState | null>;
  useRequest(purpose: Purpose): Promise<boolean>;
  recordRemaining(remaining: number): Promise<void>;
  gamesBetween(from: string, to: string): Promise<Pick<GameRow, "tip_off" | "status">[]>;
  saveGames(teams: TeamRow[], games: GameRow[]): Promise<void>;
  saveStandings(
    teams: (TeamRow & { conference: "EAST" | "WEST" })[],
    phases: PhaseRow[],
    rows: StandingRow[],
  ): Promise<void>;
  saveBoxScore(players: PlayerRow[], stats: StatRow[]): Promise<void>;
  pendingJobs(limit: number, now: string): Promise<Job[]>;
  queueSeasonPage(offset: number): Promise<void>;
  completeJob(job: Job, now: string): Promise<void>;
  failJob(job: Job, error: string, runAfter: string): Promise<void>;
  mark(marks: SyncMarks): Promise<void>;
  finish(
    runId: number,
    status: "ok" | "partial" | "failed",
    requests: number,
    summary: Record<string, number>,
    error: string | null,
  ): Promise<void>;
}
