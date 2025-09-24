import {defineConfig, devices} from "@playwright/test";
import {cucumberReporter, defineBddConfig} from "playwright-bdd";
import * as dotenv from "dotenv";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const browser = process.env.BROWSER || "chromium";
const device = process.env.DEVICE || "desktop";

dotenv.config({path: `${__dirname}/acceptance/.env`});
const features = process.env.ACCEPTANCE_FEATURE || "**/*.feature";

const testDir = defineBddConfig({
    features: `${__dirname}/acceptance/features/${features}`,
    steps: `${__dirname}/acceptance/steps/**/*.steps.ts`,
    featuresRoot: `${__dirname}/acceptance`
});

export default defineConfig({
    timeout: 60000,
    testDir,
    snapshotPathTemplate: 'acceptance/data/__screenshots__{/projectName}/{testName}{ext}',
    fullyParallel: true,
    retries: 0,
    maxFailures: process.env.CI ? 5 : 0,
    /* Opt out of parallel tests on CI. */
    workers: process.env.CI ? 1 : 5,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter: process.env.CI ? [
        ["junit", {
            outputFolder: `${__dirname}/reports/acceptance/${browser}/junit`,
            outputFile: `junit-acceptance-report-${browser}.xml`
        }],
        ['list'],
        cucumberReporter("json", {
            outputFile: `acceptance-report-${browser}-${device}.json`
        })
    ] : [
        ["html", {
            outputFolder: `${__dirname}/reports/acceptance/${browser}/html/acceptance-report.html`,
            open: "never"
        }],
        cucumberReporter("json", {
            outputFile: `${__dirname}/reports/acceptance/${browser}/json/acceptance-report-${browser}-${device}.json`
        })
    ],
    use: {
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        geolocation: { latitude: 51.5074, longitude: -0.1278 },
        permissions: ['geolocation']
    },
    projects: [
        {
            name: "chromium",
            testMatch: /^(?!.*log(in|out)).*$/,
            use: {...devices["Desktop Chrome"]}
        },
        {
            name: "chromium-login",
            testMatch: /log(in|out)/,
            use: {...devices["Desktop Chrome"]}
        },
        {
            name: "firefox",
            testMatch: /^(?!.*log(in|out)).*$/,
            use: {...devices["Desktop Firefox"]}
        },
        {
            name: "MicrosoftEdge",
            testMatch: /^(?!.*log(in|out)).*$/,
            use: {...devices["Desktop Edge"], channel: "msedge"}
        },
        {
            name: "webkit",
            testMatch: /^(?!.*log(in|out)).*$/,
            use: {...devices["Desktop Safari"], channel: "webkit"}
        },
    ]
});
