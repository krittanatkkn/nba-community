export type GameStatus = "scheduled" | "in_progress" | "final" | "postponed" | "canceled";
export type Conference = "EAST" | "WEST";
export type Phase = "preseason" | "regular" | "playoffs";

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

export interface Standing {
  team: Team;
  conference: Conference;
  position: number;
  wins: number;
  losses: number;
  winPct: number;
  gamesBack: string | null;
  streak: string | null;
  home: string | null;
  road: string | null;
  lastTen: string | null;
}

interface Dated {
  /** ISO 8601, UTC. Null until the first sync. */
  updatedAt: string | null;
  isSample: boolean;
}

export interface GameList extends Dated {
  games: Game[];
}

export interface Standings extends Dated {
  phase: Phase;
  rows: Standing[];
}
