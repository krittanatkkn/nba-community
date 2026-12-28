import { createServerClient } from "@supabase/ssr";
import { expect, test, type BrowserContext } from "@playwright/test";
import { localSupabase } from "../integration/local-supabase";

// Needs a local Supabase filled by tests/integration/sync.test.ts.
// Real sign-in goes through Google and GitHub. Here a password stands in for them.
async function signIn(context: BrowserContext, baseURL: string, email: string) {
  const password = crypto.randomUUID();
  const { error: createError } = await localSupabase().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError) throw createError;

  const jar = new Map<string, string>();
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => [...jar].map(([name, value]) => ({ name, value })),
        setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
      },
    },
  );
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await expect.poll(() => jar.size).toBeGreaterThan(0);
  await context.addCookies([...jar].map(([name, value]) => ({ name, value, url: baseURL })));
}

test("a member saves a favourite team and signs out", async ({ page, context, baseURL }, info) => {
  const id = `${info.project.name}_${Date.now().toString(36)}`;
  const email = `${id}@example.test`;
  await signIn(context, baseURL!, email);

  await page.goto("/");
  await page.getByRole("link", { name: "Pick a favourite team" }).click();
  await page.getByLabel("Favourite team").selectOption("Harbor Lights");
  await page.getByLabel("Display name").fill("<b>Courtside</b>");
  await page.getByLabel("Handle").fill("no spaces");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Use 3 to 20 letters, numbers or underscores.")).toBeVisible();

  await page.getByLabel("Favourite team").selectOption("Harbor Lights");
  await page.getByLabel("Display name").fill("<b>Courtside</b>");
  await page.getByLabel("Handle").fill(id);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Changes saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Favourite team")).toHaveValue("1");
  await expect(page.getByLabel("Handle")).toHaveValue(id);

  await page.goto(`/u/${id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("<b>Courtside</b>");
  await expect(page.getByText("Follows the Harbor Lights")).toBeVisible();
  expect(await page.content()).not.toContain(email);

  await page.goto("/");
  const card = page.getByRole("region", { name: "Your team" });
  await expect(card).toContainText("Harbor Lights 21-9");
  await expect(card).toContainText("Next: vs Summit Rams");

  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/login$/);
});

test("synced scores reach the pages, labelled as real data", async ({ page }) => {
  await page.goto("/games/501");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbor Lights at Summit Rams");
  await expect(page.getByRole("article")).toContainText("101");
  await expect(page.getByText("Sample data.")).toHaveCount(0);
  await page.goto("/standings");
  await expect(page.getByRole("row", { name: /HL|Harbor Lights/ })).toContainText("21");
});

test("a cancelled sign-in explains itself", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied");
  await expect(page.getByRole("alert").filter({ hasText: "Sign-in didn’t finish" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
});
