import { describe, expect, it } from "vitest";
import { formatTipOff, updatedAgo } from "@/lib/time";

const base = Date.parse("2026-12-25T12:00:00Z");
const before = (minutes: number) => new Date(base - minutes * 60_000).toISOString();

describe("updatedAgo", () => {
  it.each([
    [0, "Updated less than a minute ago"],
    [1, "Updated 1 minute ago"],
    [59, "Updated 59 minutes ago"],
    [60, "Updated 1 hour ago"],
    [60 * 24 * 2, "Updated 2 days ago"],
  ])("describes %i minutes", (minutes, expected) => {
    expect(updatedAgo(before(minutes), base)).toBe(expected);
  });

  it("never shows a future time when the visitor's clock is behind", () => {
    expect(updatedAgo(before(-10), base)).toBe("Updated less than a minute ago");
  });
});

describe("formatTipOff", () => {
  it("moves the date when the time zone crosses midnight", () => {
    const iso = "2026-12-26T01:30:00Z";
    expect(formatTipOff(iso, "America/New_York")).toContain("Dec 25");
    expect(formatTipOff(iso, "Asia/Bangkok")).toContain("Dec 26");
  });
});
