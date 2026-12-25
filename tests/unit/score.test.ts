import { describe, expect, it } from "vitest";
import { sampleScoreboard } from "@/lib/games/fixtures";
import { periodLabel, statusLabel, winner } from "@/lib/games/score";

const [inProgress, final, scheduled] = sampleScoreboard(Date.parse("2026-12-25T12:00:00Z")).games;

describe("winner", () => {
  it("is null while a game is in progress, even with a lead", () => {
    expect(winner(inProgress)).toBeNull();
  });
  it("is null before a game starts", () => {
    expect(winner(scheduled)).toBeNull();
  });
  it("is the team with more points once final", () => {
    expect(winner(final)).toBe("away");
  });
});

describe("labels", () => {
  it("names overtime periods", () => {
    expect([3, 4, 5].map(periodLabel)).toEqual(["Q4", "OT", "OT2"]);
  });
  it("marks a final that went to overtime", () => {
    expect(statusLabel(final)).toBe("Final, OT");
  });
});
