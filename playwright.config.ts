import { defineConfig, devices } from "@playwright/test";

// Browser tests: play the app in a real (headless) Chromium. These run on your machine only,
// with `npm run test:e2e`, and not in the deploy workflow, where they would use up the free
// tier's minutes. They start their own dev server on port 5190, so a `npm run dev` on 5173
// (and the game saved in its browser) is left alone.
const PORT = 5190;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts", // not *.test.ts, so Vitest (npm test) doesn't pick these up
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}/codenames/`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/codenames/`,
    reuseExistingServer: false,
  },
});
