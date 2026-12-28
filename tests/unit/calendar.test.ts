import { describe, expect, it } from "vitest";
import { addDays, currentGameDay, groupByDay, parseDay } from "@/lib/games/calendar";
import { sampleGames } from "@/lib/games/fixtures";

const now = Date.parse("2026-12-26T07:00:00Z");

describe("game days", () => {
  it("keeps showing last night's games until 6 am Eastern", () => {
    expect(currentGameDay(now)).toBe("2026-12-25");
    expect(currentGameDay(Date.parse("2026-12-26T11:01:00Z"))).toBe("2026-12-26");
  });

  it("moves across months and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it.each(["2026-02-30", "25-12-2026", "1999-01-01", "", undefined, ["2026-12-25"]])(
    "refuses the date %s",
    (value) => expect(parseDay(value, now)).toBeNull(),
  );
  it("accepts a real date", () => expect(parseDay("2027-01-15", now)).toBe("2027-01-15"));

  it("puts games under the US day they start on", () => {
    const [game] = sampleGames(now);
    const late = { ...game, tipOff: "2026-12-26T03:30:00Z" };
    expect(groupByDay([late]).map((day) => day.date)).toEqual(["2026-12-25"]);
  });
});
