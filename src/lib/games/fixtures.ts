import type { Conference, Game, Standing, Team, TeamLine } from "./types";

// Invented teams and results. Never replace these with provider data.
const harbor = { id: 1, name: "Harbor Lights", initials: "HL" };
const summit = { id: 2, name: "Summit Rams", initials: "SR" };
const delta = { id: 3, name: "Delta Herons", initials: "DH" };
const prairie = { id: 4, name: "Prairie Foxes", initials: "PF" };
const union = { id: 5, name: "Union Sparks", initials: "US" };
const canyon = { id: 6, name: "Canyon Owls", initials: "CO" };

export const sampleTeams: Team[] = [canyon, delta, harbor, prairie, summit, union];

const MINUTE = 60_000;
const DAY = 24 * 60;

function line(team: Team, periods: number[]): TeamLine {
  const score = periods.length ? periods.reduce((total, points) => total + points, 0) : null;
  return { team, periods, score };
}

export function sampleToday(now: number): Game[] {
  const at = (minutes: number) => new Date(now + minutes * MINUTE).toISOString();
  return [
    {
      id: 1,
      tipOff: at(-75),
      status: "in_progress",
      away: line(delta, [28, 31, 12]),
      home: line(prairie, [25, 27, 19]),
    },
    {
      id: 2,
      tipOff: at(-240),
      status: "final",
      away: line(harbor, [24, 29, 30, 26, 11]),
      home: line(summit, [23, 32, 26, 28, 7]),
    },
    {
      id: 3,
      tipOff: at(150),
      status: "scheduled",
      away: line(union, []),
      home: line(canyon, []),
    },
  ];
}

/** One game a day for two weeks either side of today. */
export function sampleGames(now: number): Game[] {
  const pairs = [
    [harbor, delta],
    [canyon, summit],
    [prairie, union],
    [delta, canyon],
    [summit, prairie],
  ];
  const others = Array.from({ length: 28 }, (_, index): Game => {
    const day = index < 14 ? index - 14 : index - 13;
    const [away, home] = pairs[index % pairs.length];
    const played = day < 0;
    return {
      id: 100 + index,
      tipOff: new Date(now + day * DAY * MINUTE).toISOString(),
      status: played ? "final" : "scheduled",
      away: line(away, played ? [25, 24 + (index % 5), 27, 26] : []),
      home: line(home, played ? [27, 26, 22 + (index % 7), 25] : []),
    };
  });
  return [...others, ...sampleToday(now)].sort((a, b) => a.tipOff.localeCompare(b.tipOff));
}

function standing(
  team: Team,
  conference: Conference,
  position: number,
  [wins, losses]: [number, number],
  gamesBack: string,
  streak: string,
): Standing {
  return {
    team,
    conference,
    position,
    wins,
    losses,
    winPct: wins / (wins + losses),
    gamesBack,
    streak,
    home: `${Math.ceil(wins / 2)}-${Math.floor(losses / 2)}`,
    road: `${Math.floor(wins / 2)}-${Math.ceil(losses / 2)}`,
    lastTen: "6-4",
  };
}

export const sampleStandings: Standing[] = [
  standing(harbor, "EAST", 1, [21, 9], "-", "W4"),
  standing(delta, "EAST", 2, [17, 13], "4", "L1"),
  standing(union, "EAST", 3, [11, 19], "10", "L3"),
  standing(summit, "WEST", 1, [20, 11], "-", "L1"),
  standing(prairie, "WEST", 2, [16, 14], "3.5", "W2"),
  standing(canyon, "WEST", 3, [9, 22], "11", "W1"),
];
