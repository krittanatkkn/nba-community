import { describe, expect, it } from "vitest";
import { leagueDate, makePlan, scoreInterval, seasonOf } from "../../supabase/functions/sync/plan.ts";
import type { SyncState } from "../../supabase/functions/sync/types.ts";

const at = (iso: string) => Date.parse(iso);
const idle = (now: number): SyncState => ({
  run_id: 1,
  scores_left: 45,
  last_scores_at: new Date(now).toISOString(),
  last_schedule_at: new Date(now).toISOString(),
  last_standings_at: new Date(now).toISOString(),
  last_season_load_at: new Date(now).toISOString(),
});
const minutesAgo = (now: number, minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe("league calendar", () => {
  it("keeps a late game on the day it started in the US", () => {
    expect(leagueDate(at("2026-12-26T03:30:00Z"))).toBe("2026-12-25");
  });
  it("numbers a season by the year it ends", () => {
    expect(seasonOf(at("2026-10-20T23:00:00Z"))).toBe(2027);
    expect(seasonOf(at("2027-06-15T23:00:00Z"))).toBe(2027);
  });
});

describe("makePlan", () => {
  const now = at("2026-12-26T02:00:00Z");
  const evening = [{ tip_off: "2026-12-26T00:30:00Z", status: "in_progress" as const }];

  it("does nothing when nothing is due", () => {
    expect(makePlan(idle(now), [], now)).toEqual({
      scoreDates: [],
      scheduleDates: [],
      standings: false,
      loadSeason: false,
    });
  });

  it("fetches scores 10 minutes after the last time while a game is on", () => {
    const state = idle(now);
    expect(makePlan({ ...state, last_scores_at: minutesAgo(now, 5) }, evening, now).scoreDates).toEqual([]);
    expect(makePlan({ ...state, last_scores_at: minutesAgo(now, 10) }, evening, now).scoreDates).toEqual([
      "2026-12-25",
    ]);
  });

  it("does not spend score requests before tip-off or after the game", () => {
    const state = { ...idle(now), last_scores_at: null };
    expect(
      makePlan(state, [{ tip_off: "2026-12-26T03:00:00Z", status: "scheduled" }], now).scoreDates,
    ).toEqual([]);
    expect(
      makePlan(state, [{ tip_off: "2026-12-26T00:00:00Z", status: "final" }], now).scoreDates,
    ).toEqual([]);
  });

  it("leaves a game that never closed to the schedule refresh", () => {
    const stuck = [{ tip_off: "2026-12-24T01:00:00Z", status: "in_progress" as const }];
    const plan = makePlan({ ...idle(now), last_scores_at: null, last_schedule_at: null }, stuck, now);
    expect(plan.scoreDates).toEqual([]);
    expect(plan.scheduleDates).toEqual(["2026-12-25", "2026-12-26", "2026-12-23"]);
  });

  it("stretches the interval on a long day so the budget lasts", () => {
    const start = at("2026-12-25T17:00:00Z");
    const longDay = ["17:00", "19:30", "22:00"]
      .map((time) => ({ tip_off: `2026-12-25T${time}:00Z`, status: "scheduled" as const }))
      .concat({ tip_off: "2026-12-26T03:30:00Z", status: "scheduled" });
    const interval = scoreInterval(longDay, 45, start);
    expect(interval / 60_000).toBeCloseTo(18, 1);
    expect(scoreInterval(evening, 45, now)).toBe(600_000);
  });

  it("never needs more than the daily score budget", () => {
    const games = ["17:00", "20:00", "23:00"]
      .map((time) => ({ tip_off: `2026-12-25T${time}:00Z`, status: "scheduled" as const }))
      .concat({ tip_off: "2026-12-26T03:30:00Z", status: "scheduled" });
    let state: SyncState = { ...idle(at("2026-12-25T16:50:00Z")), last_scores_at: null };
    let used = 0;
    for (let t = at("2026-12-25T16:50:00Z"); t < at("2026-12-26T06:30:00Z"); t += 600_000) {
      const dates = makePlan(state, games, t).scoreDates;
      if (dates.length > 0) {
        used += dates.length;
        state = { ...state, scores_left: 45 - used, last_scores_at: new Date(t).toISOString() };
      }
    }
    expect(used).toBeGreaterThan(30);
    expect(used).toBeLessThanOrEqual(45);
  });
});
