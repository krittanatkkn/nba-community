import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const path of ["/", "/about"]) {
  test(`${path} fits the screen, is accessible and shows the disclaimer`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(path);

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

test("keyboard users can skip to the content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("unknown pages show a way back", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "See the scoreboard" })).toBeVisible();
});
