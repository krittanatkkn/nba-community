// Decides what is due. Pure functions of the time and the stored state.
import type { GameRow, SyncState } from "./types.ts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const GAME_LENGTH = 3 * HOUR;
/** A game still open after this long is picked up by the schedule refresh. */
const STALE_AFTER = 6 * HOUR;

type OpenGame = Pick<GameRow, "tip_off" | "status">;

export interface Plan {
  scoreDates: string[];
  scheduleDates: string[];
  standings: boolean;
  loadSeason: boolean;
}

/** The league's calendar day. Game days are organised by US Eastern time. */
export function leagueDate(time: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(time);
}

/** Highlightly numbers a season by the year it ends: 2026-27 is 2027. */
export function seasonOf(time: number): number {
  const [year, month] = leagueDate(time).split("-").map(Number);
  return month >= 9 ? year + 1 : year;
}

function isOlderThan(last: string | null, age: number, now: number): boolean {
  return last === null || now - Date.parse(last) >= age;
}

/** At least 10 minutes, or longer when the budget must last until the final game ends. */
export function scoreInterval(games: OpenGame[], scoresLeft: number, now: number): number {
  const ends = games
    .filter((game) => game.status === "scheduled" || game.status === "in_progress")
    .map((game) => Date.parse(game.tip_off))
    .filter((tipOff) => tipOff < now + 14 * HOUR)
    .map((tipOff) => tipOff + GAME_LENGTH);
  const timeLeft = Math.max(0, Math.max(now, ...ends) - now);
  return Math.max(10 * MINUTE, timeLeft / Math.max(1, scoresLeft));
}

export function makePlan(state: SyncState, games: OpenGame[], now: number): Plan {
  const open = games.filter((game) => game.status === "scheduled" || game.status === "in_progress");
  const started = open.filter((game) => Date.parse(game.tip_off) <= now);
  const active = started.filter((game) => now - Date.parse(game.tip_off) < STALE_AFTER);
  const stale = started.filter((game) => now - Date.parse(game.tip_off) >= STALE_AFTER);
  const datesOf = (list: OpenGame[]) => [
    ...new Set(list.map((game) => leagueDate(Date.parse(game.tip_off)))),
  ];

  // Cron is not exact to the second, so allow a minute of slack.
  const interval = scoreInterval(games, state.scores_left, now) - MINUTE;
  const scoreDates = isOlderThan(state.last_scores_at, interval, now) ? datesOf(active) : [];

  const scheduleDue = isOlderThan(state.last_schedule_at, 12 * HOUR - MINUTE, now);
  const scheduleDates = scheduleDue
    ? [
        ...new Set([leagueDate(now), leagueDate(now + 24 * HOUR), ...datesOf(stale).slice(0, 1)]),
      ].filter((date) => !scoreDates.includes(date))
    : [];

  return {
    scoreDates,
    scheduleDates,
    standings: isOlderThan(state.last_standings_at, 12 * HOUR - MINUTE, now),
    loadSeason: isOlderThan(state.last_season_load_at, 7 * 24 * HOUR, now),
  };
}
