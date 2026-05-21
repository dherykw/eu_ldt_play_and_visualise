// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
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
    timeout: 120000,
    expect: {timeout: 10000},
    testDir,
    snapshotPathTemplate: 'acceptance/data/__screenshots__{/projectName}/{testName}{ext}',
    fullyParallel: true,
    retries: 1,
    maxFailures: process.env.CI ? 15 : 0,
    /* Opt out of parallel tests on CI. */
    workers: process.env.CI ? 2 : 5,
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
        geolocation: {latitude: 39.47722, longitude: -0.37667},
        permissions: ['geolocation'],
    },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                viewport: {width: 1920, height: 1080},
            }
        },
        {
            name: "login",
            testMatch: /log(in|out)/,
            use: {
                ...devices["Desktop Chrome"],
                viewport: {width: 1920, height: 1080},
            }
        },
        {
            name: "firefox",
            use: {
                ...devices["Desktop Firefox"],
                viewport: {width: 1920, height: 1080},
            }
        },
        {
            name: "msedge",
            use: {
                ...devices["Desktop Edge"], channel: "msedge",
                viewport: {width: 1920, height: 1080},
            }
        },
        {
            name: "webkit",
            use: {
                ...devices["Desktop Safari"], channel: "webkit",
                viewport: {width: 1920, height: 1080},
            }
        },
    ]
});
