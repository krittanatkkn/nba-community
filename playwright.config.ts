import { defineConfig } from "@playwright/test";

const port = 3100;
// CI installs Chromium. Locally, use the Edge browser that is already on Windows.
const channel = process.env.CI ? undefined : "msedge";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${port}`, channel, trace: "on-first-retry" },
  projects: [
    { name: "phone", use: { viewport: { width: 360, height: 740 } } },
    { name: "laptop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run start -- --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
});
