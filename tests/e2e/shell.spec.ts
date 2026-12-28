import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of ["/", "/schedule", "/standings", "/standings?view=league", "/games/2", "/login", "/about"]) {
  test(`${path} fits the screen, is accessible and shows the disclaimer`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await expect(page.getByRole("contentinfo")).toContainText(
      "Unofficial fan project, not affiliated with the NBA",
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("scoreboard labels sample data and shows how old it is", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Sample data.")).toBeVisible();
  await expect(page.getByText(/^Updated .* ago$/)).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(3);
});

test("a game opens from the scoreboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Game page for Harbor Lights at Summit Rams" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbor Lights at Summit Rams");
  await expect(page.getByText("Final, OT").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("21-9, number 1 in the East")).toBeVisible();
});

test("the schedule filters by team and moves through dates", async ({ page }) => {
  await page.goto("/schedule");
  await page.getByLabel("Team").selectOption("Harbor Lights");
  await page.getByRole("button", { name: "Show games" }).click();
  await expect(page).toHaveURL(/team=1/);
  const games = page.getByRole("article");
  await expect(games.first()).toBeVisible();
  for (const name of await games.evaluateAll((list) => list.map((item) => item.getAttribute("aria-label")))) {
    expect(name).toContain("Harbor Lights");
  }
  const before = page.url();
  await page.getByRole("link", { name: "Earlier" }).click();
  await expect(page).not.toHaveURL(before);
  await expect(page).toHaveURL(/team=1/);
  await expect(page.getByLabel("Team")).toHaveValue("1");
});

test("a mistyped date falls back to today", async ({ page }) => {
  await page.goto("/schedule?from=2026-99-99&team=abc");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Schedule");
  await expect(page.getByLabel("Team")).toHaveValue("");
});

test("standings show both conferences and the whole league", async ({ page }) => {
  await page.goto("/standings");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["East", "West"]);
  await page.getByRole("link", { name: "Whole league" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Whole league"]);
  await expect(page.getByRole("row")).toHaveCount(7);
});

test("settings are only for members", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
});

test("keyboard users can skip to the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

for (const path of ["/no-such-page", "/games/999999", "/games/abc", "/u/nobody_here"]) {
  test(`${path} says it was not found`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("link", { name: "See the scoreboard" })).toBeVisible();
  });
}
