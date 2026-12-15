import { defineConfig, devices } from "@playwright/test";

const port = 3100;

// Phone first: every end-to-end test runs on a phone-sized screen.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  // One at a time: the tests share one local database and email catcher.
  workers: 1,
  retries: 0,
  reporter: [["list"], ["junit", { outputFile: "test-results/e2e.xml" }]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    url: `http://localhost:${port}`,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
});
