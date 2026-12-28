import "server-only";
import { cacheLife } from "next/cache";
import { sportsDatabase } from "@/lib/supabase/admin";
import { addDays, currentGameDay, leagueDate, seasonOf } from "./calendar";
import { sampleGames, sampleStandings, sampleTeams, sampleToday } from "./fixtures";
import type { Conference, Game, GameList, GameStatus, Phase, Standings, Team } from "./types";

// Every page reads through this file. It reads Postgres and never calls the provider.
// Without Supabase settings it returns invented sample data.

type Database = NonNullable<ReturnType<typeof sportsDatabase>>;

interface TeamRow {
  id: number;
  name: string;
  abbreviation: string;
}

interface GameRow {
  id: number;
  tip_off: string;
  status: GameStatus;
  home_score: number | null;
  away_score: number | null;
  home_periods: number[];
  away_periods: number[];
  home: TeamRow;
  away: TeamRow;
}

interface StandingRow {
  conference: Conference;
  position: number;
  wins: number;
  losses: number;
  games_back: string | null;
  streak: string | null;
  home_record: string | null;
  road_record: string | null;
  last_ten: string | null;
  updated_at: string;
  team: TeamRow;
}

const GAME_COLUMNS = `id, tip_off, status, home_score, away_score, home_periods, away_periods,
  home:teams!games_home_team_id_fkey (id, name, abbreviation),
  away:teams!games_away_team_id_fkey (id, name, abbreviation)`;

const toTeam = (row: TeamRow): Team => ({ id: row.id, name: row.name, initials: row.abbreviation });

const toGame = (row: GameRow): Game => ({
  id: row.id,
  tipOff: row.tip_off,
  status: row.status,
  home: { team: toTeam(row.home), score: row.home_score, periods: row.home_periods },
  away: { team: toTeam(row.away), score: row.away_score, periods: row.away_periods },
});

async function read<T>(name: string, query: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(`Could not read ${name}: ${error.message}`);
  return data as T;
}

async function lastScoreUpdate(db: Database): Promise<string | null> {
  const state = await read<{ last_scores_at: string | null } | null>(
    "sync state",
    db.from("sync_state").select("last_scores_at").maybeSingle(),
  );
  return state?.last_scores_at ?? null;
}

async function readGames(db: Database, from: string, to: string, teamId: number | null) {
  let query = db
    .from("games")
    .select(GAME_COLUMNS)
    // Wide enough for any time zone offset. The exact league day is checked below.
    .gte("tip_off", `${from}T00:00:00Z`)
    .lt("tip_off", `${addDays(to, 2)}T00:00:00Z`)
    .order("tip_off")
    .order("id");
  if (teamId !== null) query = query.or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`);
  const rows = await read<GameRow[]>("games", query);
  return rows.map(toGame).filter((game) => {
    const day = leagueDate(Date.parse(game.tipOff));
    return day >= from && day <= to;
  });
}

const sampleUpdatedAt = (now: number) => new Date(now - 6 * 60_000).toISOString();

/** The current time, at most a few minutes old, so pages can choose dates. */
export async function getClock(): Promise<{ now: number; day: string }> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  return { now, day: currentGameDay(now) };
}

export async function getScoreboard(): Promise<GameList & { day: string }> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  const day = currentGameDay(now);
  const db = sportsDatabase();
  if (!db) return { day, games: sampleToday(now), updatedAt: sampleUpdatedAt(now), isSample: true };
  const [games, updatedAt] = await Promise.all([readGames(db, day, day, null), lastScoreUpdate(db)]);
  return { day, games, updatedAt, isSample: false };
}

/** Games from one league day to another, both included. */
export async function getSchedule(from: string, to: string, teamId: number | null): Promise<GameList> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  const db = sportsDatabase();
  if (!db) {
    const games = sampleGames(now).filter((game) => {
      const day = leagueDate(Date.parse(game.tipOff));
      const plays = teamId === null || game.home.team.id === teamId || game.away.team.id === teamId;
      return plays && day >= from && day <= to;
    });
    return { games, updatedAt: sampleUpdatedAt(now), isSample: true };
  }
  const [games, updatedAt] = await Promise.all([readGames(db, from, to, teamId), lastScoreUpdate(db)]);
  return { games, updatedAt, isSample: false };
}

export async function getGame(
  id: number,
): Promise<{ game: Game; updatedAt: string; isSample: boolean } | null> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  const db = sportsDatabase();
  if (!db) {
    const game = sampleGames(now).find((item) => item.id === id);
    return game ? { game, updatedAt: sampleUpdatedAt(now), isSample: true } : null;
  }
  const row = await read<(GameRow & { updated_at: string }) | null>(
    "a game",
    db.from("games").select(`${GAME_COLUMNS}, updated_at`).eq("id", id).maybeSingle(),
  );
  return row ? { game: toGame(row), updatedAt: row.updated_at, isSample: false } : null;
}

export async function getStandings(): Promise<Standings> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  const db = sportsDatabase();
  if (!db) {
    return { phase: "regular", rows: sampleStandings, updatedAt: sampleUpdatedAt(now), isSample: true };
  }
  const select = (phase: Phase) =>
    read<StandingRow[]>(
      "standings",
      db
        .from("standings")
        .select(
          `conference, position, wins, losses, games_back, streak, home_record, road_record,
          last_ten, updated_at, team:teams (id, name, abbreviation)`,
        )
        .eq("season", seasonOf(now))
        .eq("phase", phase)
        .order("position"),
    );
  // The league table is the regular season. Before it starts, show preseason records.
  let phase: Phase = "regular";
  let rows = await select(phase);
  if (!rows.some((row) => row.wins + row.losses > 0)) {
    const preseason = await select("preseason");
    if (preseason.length > 0) [phase, rows] = ["preseason", preseason];
  }
  return {
    phase,
    rows: rows.map((row) => ({
      team: toTeam(row.team),
      conference: row.conference,
      position: row.position,
      wins: row.wins,
      losses: row.losses,
      winPct: row.wins + row.losses > 0 ? row.wins / (row.wins + row.losses) : 0,
      gamesBack: row.games_back,
      streak: row.streak,
      home: row.home_record,
      road: row.road_record,
      lastTen: row.last_ten,
    })),
    updatedAt: rows[0]?.updated_at ?? null,
    isSample: false,
  };
}

/** League teams, by name. Exhibition opponents have no conference and are left out. */
export async function getTeams(): Promise<Team[]> {
  "use cache";
  cacheLife("minutes");
  const db = sportsDatabase();
  if (!db) return sampleTeams;
  const rows = await read<TeamRow[]>(
    "teams",
    db.from("teams").select("id, name, abbreviation").not("conference", "is", null).order("name"),
  );
  return rows.map(toTeam);
}
