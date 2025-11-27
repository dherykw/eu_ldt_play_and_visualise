// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import * as oldConfig from "./tests/playwright.config";
import {devices} from "@playwright/test";

const browser: string = process.env.BROWSER || 'chromium';

function useBrowser(browserName: string) {
    const projectObject = {
        name: "chromium",
        browser: "Desktop Chrome",
        channel: undefined
    };
    switch (browserName) {
        case "firefox":
            projectObject.name = 'firefox';
            projectObject.browser = "Desktop Firefox";
            break;
        case "msedge":
            projectObject.name = 'msedge';
            projectObject.browser = "Desktop Edge";
    }
    return projectObject
}

const defineConfig = oldConfig.default;
defineConfig.globalSetup =  'tests/acceptance_setup/setup_data.ts';
defineConfig.projects = [
    {
        name: "Authorisation",
        testMatch: /log(in|out)/,
        use: {
            ...devices[useBrowser(browser).browser],
            channel: useBrowser(browser).channel,
            viewport: {width: 1920, height: 1080},
        }
    },
    {
        name: useBrowser(browser).name,
        testMatch: /^(?!.*log(in|out)).*$/,
        use: {
            ...devices[useBrowser(browser).browser],
            channel: useBrowser(browser).channel,
            viewport: {width: 1920, height: 1080},
        },
    }
];
export default defineConfig;
