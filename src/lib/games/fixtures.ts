import type { Game, Scoreboard, TeamLine } from "./types";

// Invented teams and results. Never replace these with provider data.
const teams = {
  harbor: { id: 1, name: "Harbor Lights", initials: "HL" },
  summit: { id: 2, name: "Summit Rams", initials: "SR" },
  delta: { id: 3, name: "Delta Herons", initials: "DH" },
  prairie: { id: 4, name: "Prairie Foxes", initials: "PF" },
  union: { id: 5, name: "Union Sparks", initials: "US" },
  canyon: { id: 6, name: "Canyon Owls", initials: "CO" },
};

const MINUTE = 60_000;

function line(team: TeamLine["team"], periods: number[]): TeamLine {
  const score = periods.length ? periods.reduce((total, points) => total + points, 0) : null;
  return { team, periods, score };
}

export function sampleScoreboard(now: number): Scoreboard {
  const at = (minutes: number) => new Date(now + minutes * MINUTE).toISOString();
  const games: Game[] = [
    {
      id: 1,
      tipOff: at(-75),
      status: "in_progress",
      away: line(teams.delta, [28, 31, 12]),
      home: line(teams.prairie, [25, 27, 19]),
    },
    {
      id: 2,
      tipOff: at(-240),
      status: "final",
      away: line(teams.harbor, [24, 29, 30, 26, 11]),
      home: line(teams.summit, [23, 32, 26, 28, 7]),
    },
    {
      id: 3,
      tipOff: at(150),
      status: "scheduled",
      away: line(teams.union, []),
      home: line(teams.canyon, []),
    },
  ];
  return { games, updatedAt: at(-6), isSample: true };
}
