import { describe, expect, it } from "vitest";
import { profileInput } from "@/lib/profile-input";

const valid = { displayName: " Courtside ", handle: "Court_Side", favouriteTeamId: "14" };

describe("profile input", () => {
  it("tidies valid input", () => {
    expect(profileInput.parse(valid)).toEqual({
      displayName: "Courtside",
      handle: "court_side",
      favouriteTeamId: 14,
    });
    expect(profileInput.parse({ ...valid, favouriteTeamId: "" }).favouriteTeamId).toBeNull();
  });

  it.each([
    { displayName: "   " },
    { displayName: "x".repeat(41) },
    { displayName: "a\u0000b" },
    { handle: "ab" },
    { handle: "no spaces" },
    { favouriteTeamId: "1 or 1=1" },
  ])("refuses %o", (change) => {
    expect(profileInput.safeParse({ ...valid, ...change }).success).toBe(false);
  });
});
