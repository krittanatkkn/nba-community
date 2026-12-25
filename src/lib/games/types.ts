export type GameStatus = "scheduled" | "in_progress" | "final" | "postponed";

export interface Team {
  id: number;
  name: string;
  /** Two or three letters, shown in place of a logo. */
  initials: string;
}

export interface TeamLine {
  team: Team;
  score: number | null;
  /** Points per period. Overtime periods follow the fourth. */
  periods: number[];
}

export interface Game {
  id: number;
  /** ISO 8601, UTC. */
  tipOff: string;
  status: GameStatus;
  home: TeamLine;
  away: TeamLine;
}

export interface Scoreboard {
  games: Game[];
  /** ISO 8601, UTC. */
  updatedAt: string;
  isSample: boolean;
}
