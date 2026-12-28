import type { Game, GameStatus } from "./types";

const labels: Record<GameStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  final: "Final",
  postponed: "Postponed",
  canceled: "Canceled",
};

export function periodLabel(index: number): string {
  if (index < 4) return `Q${index + 1}`;
  return index === 4 ? "OT" : `OT${index - 3}`;
}

export function periodCount(game: Game): number {
  return Math.max(4, game.home.periods.length, game.away.periods.length);
}

export function statusLabel(game: Game): string {
  if (game.status === "final" && periodCount(game) > 4) {
    return `Final, ${periodLabel(periodCount(game) - 1)}`;
  }
  return labels[game.status];
}

/** Null until a game is final, so an early lead is never shown as a win. */
export function winner(game: Game): "home" | "away" | null {
  const { home, away, status } = game;
  if (status !== "final" || home.score === null || away.score === null) return null;
  if (home.score === away.score) return null;
  return home.score > away.score ? "home" : "away";
}
