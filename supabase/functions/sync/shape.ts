// Turns provider responses into our rows. The mapping comes from the owner's
// earlier app, which has read real 2026-27 responses. Logos are dropped on purpose.
import type {
  GameRow,
  GameStatus,
  Phase,
  PhaseRow,
  PlayerRow,
  StandingRow,
  StatKey,
  StatRow,
  TeamRow,
} from "./types.ts";

interface ProviderTeam {
  id: number;
  name?: string;
  displayName?: string;
  abbreviation?: string;
}

export interface ProviderMatch {
  id: number;
  date: string;
  homeTeam: ProviderTeam;
  awayTeam: ProviderTeam;
  state?: {
    description?: string;
    score?: { homeTeam?: unknown[]; awayTeam?: unknown[] };
  };
}

export interface ProviderStandings {
  abbreviation: string;
  seasonType: string;
  startDate: string;
  endDate: string;
  data?: { team: ProviderTeam; statistics?: { displayName: string; value: unknown }[] }[];
}

export interface ProviderBox {
  team: ProviderTeam;
  boxScores?: {
    player: { id: number; name: string; jersey?: string | number | null };
    statistics?: { name: string; value: unknown }[];
  }[];
}

const STATS: Record<StatKey, string> = {
  minutes: "Total Minutes Played",
  points: "Total Points Scored",
  field_goals_made: "Successful Field Goals",
  field_goals_attempted: "Total Field Goals",
  threes_made: "Successful 3PT Field Goals",
  threes_attempted: "Total 3PT Field Goals",
  free_throws_made: "Successful Free Throws",
  free_throws_attempted: "Total Free Throws",
  offensive_rebounds: "Total Offensive Rebounds",
  defensive_rebounds: "Total Defensive Rebounds",
  rebounds: "Total Rebounds",
  assists: "Total Assists",
  steals: "Total Steals",
  blocks: "Total Blocks",
  turnovers: "Total Turnovers",
  fouls: "Total Fouls",
  plus_minus: "Plus Minus",
};

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string | null {
  return value === null || value === undefined || value === "" ? null : String(value);
}

export function shapeTeam(team: ProviderTeam): TeamRow {
  const name = team.displayName ?? team.name ?? "Unknown team";
  return {
    id: team.id,
    name,
    short_name: team.name ?? name,
    abbreviation: team.abbreviation ?? name.slice(0, 3).toUpperCase(),
  };
}

export function shapeStatus(description: string): GameStatus {
  if (/^finish/i.test(description)) return "final";
  if (/cancel/i.test(description)) return "canceled";
  if (/postpon|suspend|abandon/i.test(description)) return "postponed";
  if (description === "" || /^(scheduled|not started|to be announced|unknown)/i.test(description)) {
    return "scheduled";
  }
  return "in_progress";
}

export function shapeMatch(match: ProviderMatch, season: number, now: string): GameRow {
  const periods = (values?: unknown[]) => (values ?? []).map((value) => toNumber(value) ?? 0);
  const total = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) : null;

  let status = shapeStatus(match.state?.description ?? "");
  const played = status === "final" || status === "in_progress";
  const home = played ? periods(match.state?.score?.homeTeam) : [];
  const away = played ? periods(match.state?.score?.awayTeam) : [];
  // A result without points is not a result yet. The next sync corrects it.
  if (status === "final" && (!total(home) || !total(away))) status = "in_progress";

  return {
    id: match.id,
    season,
    tip_off: new Date(match.date).toISOString(),
    status,
    home_team_id: match.homeTeam.id,
    away_team_id: match.awayTeam.id,
    home_score: total(home),
    away_score: total(away),
    home_periods: home,
    away_periods: away,
    updated_at: now,
  };
}

export function shapePhase(seasonType: string): Phase | null {
  if (/pre/i.test(seasonType)) return "preseason";
  if (/regular/i.test(seasonType)) return "regular";
  if (/post|playoff/i.test(seasonType)) return "playoffs";
  return null;
}

export function shapeStandings(tables: ProviderStandings[], season: number, now: string) {
  const teams = new Map<number, TeamRow & { conference: "EAST" | "WEST" }>();
  const phases = new Map<Phase, PhaseRow>();
  const rows: StandingRow[] = [];

  for (const table of tables) {
    const phase = shapePhase(table.seasonType);
    const conference = table.abbreviation;
    if (!phase || (conference !== "EAST" && conference !== "WEST")) continue;
    phases.set(phase, { season, phase, starts_at: table.startDate, ends_at: table.endDate });

    for (const [index, entry] of (table.data ?? []).entries()) {
      const stat = new Map((entry.statistics ?? []).map((item) => [item.displayName, item.value]));
      const wins = toNumber(stat.get("Wins"));
      const losses = toNumber(stat.get("Losses"));
      if (wins === null || losses === null) continue;
      teams.set(entry.team.id, { ...shapeTeam(entry.team), conference });
      rows.push({
        season,
        phase,
        team_id: entry.team.id,
        conference,
        position: toNumber(stat.get("Position")) ?? index + 1,
        wins,
        losses,
        win_pct: toNumber(stat.get("Win Percentage")),
        games_back: toText(stat.get("Games Back")),
        streak: toText(stat.get("Streak")),
        home_record: toText(stat.get("Home")),
        road_record: toText(stat.get("Road")),
        last_ten: toText(stat.get("Last Ten Games")),
        points_for: toNumber(stat.get("Points For")),
        points_against: toNumber(stat.get("Points Against")),
        updated_at: now,
      });
    }
  }
  return { teams: [...teams.values()], phases: [...phases.values()], rows };
}

export function shapeBoxScore(boxes: ProviderBox[], gameId: number, now: string) {
  const players = new Map<number, PlayerRow>();
  const stats = new Map<number, StatRow>();

  for (const box of boxes) {
    for (const { player, statistics } of box.boxScores ?? []) {
      const byName = new Map((statistics ?? []).map((item) => [item.name, toNumber(item.value)]));
      // Renamed stats would otherwise be stored as zeros for everyone.
      if (byName.size > 0 && !byName.has(STATS.points)) {
        throw new Error("The provider changed its box score stat names");
      }
      const values = Object.fromEntries(
        Object.entries(STATS).map(([key, name]) => [key, Math.round(byName.get(name) ?? 0)]),
      ) as Record<StatKey, number>;
      if (values.minutes <= 0) continue;
      players.set(player.id, {
        id: player.id,
        name: player.name,
        jersey: toText(player.jersey),
        updated_at: now,
      });
      stats.set(player.id, {
        game_id: gameId,
        player_id: player.id,
        team_id: box.team.id,
        updated_at: now,
        ...values,
      });
    }
  }
  return { players: [...players.values()], stats: [...stats.values()] };
}
