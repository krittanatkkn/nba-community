import { describe, expect, it } from "vitest";
import {
  shapeBoxScore,
  shapeMatch,
  shapeStandings,
  shapeStatus,
} from "../../supabase/functions/sync/shape.ts";

const now = "2026-12-25T12:00:00.000Z";
const home = { id: 1, name: "Lights", displayName: "Harbor Lights", abbreviation: "HL" };
const away = { id: 2, name: "Rams", displayName: "Summit Rams", abbreviation: "SR" };
const match = (description: string, homePoints: unknown[] = [], awayPoints: unknown[] = []) => ({
  id: 9,
  date: "2026-12-25T01:00:00.000Z",
  homeTeam: home,
  awayTeam: away,
  state: { description, score: { homeTeam: homePoints, awayTeam: awayPoints } },
});

describe("games", () => {
  it.each([
    ["Finished", "final"],
    ["Scheduled", "scheduled"],
    ["", "scheduled"],
    ["Postponed", "postponed"],
    ["Cancelled", "canceled"],
    ["Third quarter", "in_progress"],
    ["Half time", "in_progress"],
  ])("reads the status %s", (text, expected) => {
    expect(shapeStatus(text)).toBe(expected);
  });

  it("adds up the periods, including overtime", () => {
    const game = shapeMatch(match("Finished", [20, 20, 20, 20, 9], [20, 20, 20, 20, 7]), 2027, now);
    expect(game).toMatchObject({ status: "final", home_score: 89, away_score: 87 });
  });

  it("has no score before tip-off", () => {
    const game = shapeMatch(match("Scheduled", [0, 0], [0, 0]), 2027, now);
    expect(game).toMatchObject({ home_score: null, away_score: null, home_periods: [] });
  });

  it("does not call a game final until it has points", () => {
    expect(shapeMatch(match("Finished"), 2027, now).status).toBe("in_progress");
  });
});

describe("standings", () => {
  it("reads records and skips phases it does not know", () => {
    const table = (seasonType: string) => ({
      abbreviation: "EAST",
      seasonType,
      startDate: "2026-10-20T07:00:00.000Z",
      endDate: "2027-04-12T06:59:00.000Z",
      data: [
        {
          team: home,
          statistics: [
            { displayName: "Wins", value: 20 },
            { displayName: "Losses", value: "9" },
            { displayName: "Games Back", value: "-" },
          ],
        },
      ],
    });
    const result = shapeStandings([table("Regular Season"), table("Something new")], 2027, now);
    expect(result.phases.map((phase) => phase.phase)).toEqual(["regular"]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({ wins: 20, losses: 9, position: 1, games_back: "-" });
    expect(result.teams[0].conference).toBe("EAST");
  });
});

describe("box scores", () => {
  const box = (statistics: { name: string; value: unknown }[]) => [
    { team: home, boxScores: [{ player: { id: 5, name: "Example Player", jersey: 0 }, statistics }] },
  ];
  it("keeps jersey number zero", () => {
    const result = shapeBoxScore(
      box([
        { name: "Total Minutes Played", value: 30 },
        { name: "Total Points Scored", value: 12 },
      ]),
      9,
      now,
    );
    expect(result.players[0].jersey).toBe("0");
    expect(result.stats[0]).toMatchObject({ game_id: 9, team_id: 1, points: 12, assists: 0 });
  });
  it("leaves out players who did not play", () => {
    const result = shapeBoxScore(box([{ name: "Total Points Scored", value: 0 }]), 9, now);
    expect(result.stats).toEqual([]);
  });
  it("refuses renamed stats instead of storing zeros", () => {
    expect(() => shapeBoxScore(box([{ name: "Points", value: 12 }]), 9, now)).toThrow(/stat names/);
  });
});
