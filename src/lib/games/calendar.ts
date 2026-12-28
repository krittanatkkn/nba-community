import { leagueDate } from "../../../supabase/functions/sync/plan.ts";
import type { Game } from "./types";

export { leagueDate, seasonOf } from "../../../supabase/functions/sync/plan.ts";

const DAY = 86_400_000;

/** Moves a calendar day such as 2026-12-25 by a number of days. */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

/** The game day to show now. A day ends at 6 am US Eastern, after the last late game. */
export function currentGameDay(now: number): string {
  return leagueDate(now - 6 * 3_600_000);
}

/** Accepts a real calendar day within a year of now, otherwise returns null. */
export function parseDay(value: unknown, now: number): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || Math.abs(time - now) > 366 * DAY) return null;
  return new Date(time).toISOString().startsWith(value) ? value : null;
}

export function formatDay(date: string, style: "long" | "short" = "long"): string {
  return new Intl.DateTimeFormat("en", {
    weekday: style === "long" ? "long" : undefined,
    month: style === "long" ? "long" : "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(Date.parse(`${date}T00:00:00Z`));
}

export function groupByDay(games: Game[]): { date: string; games: Game[] }[] {
  const days = new Map<string, Game[]>();
  for (const game of games) {
    const date = leagueDate(Date.parse(game.tipOff));
    days.set(date, [...(days.get(date) ?? []), game]);
  }
  return [...days].map(([date, list]) => ({ date, games: list }));
}
