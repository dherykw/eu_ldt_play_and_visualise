import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddConfig } from "playwright-bdd";
import * as dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname } from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browser = process.env.BROWSER || "chromium";
const device = process.env.DEVICE || "desktop";

dotenv.config({ path: `${__dirname}/acceptance/.env` });
const features = process.env.ACCEPTANCE_FEATURE || "**/*.feature";

const testDir = defineBddConfig({
  features: `${__dirname}/acceptance/features/${features}`,
  steps: `${__dirname}/acceptance/steps/**/*.steps.ts`,
  featuresRoot: `${__dirname}/acceptance`
});

export default defineConfig({
  testDir,
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 1 : 0,
  maxFailures: process.env.CI ? 2 : 1,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : 1,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [
    ["junit", {
      outputFolder: `${__dirname}/reports/acceptance/${browser}/junit`,
      outputFile: `junit-acceptance-report-${browser}.xml`
    }]
  ] : [
    ["html", {
      outputFolder: `${__dirname}/reports/acceptance/${browser}/html/acceptance-report.html`,
      open: "on-failure"
    }],
    cucumberReporter("json", {
      outputFile: `${__dirname}/reports/acceptance/${browser}/json/acceptance-report-${browser}-${device}.json`
    })
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    // baseURL: 'http://127.0.0.1:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "retain-on-failure",
    screenshot: "only-on-failure"
  },
  // globalTeardown: `${__dirname}/acceptance/support/globalTeardown.ts`,
  /* Configure projects for major browsers */
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] }
    },
    {
      name: "MicrosoftEdge",
      use: { ...devices["Desktop Edge"], channel: "msedge" }
    }
  ]
});
