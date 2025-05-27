import * as oldConfig from './frontend/playwright.config'
import {devices} from "@playwright/test";

const defineConfig = oldConfig.default;
defineConfig.reporter = [
    ['html', {outputFolder: 'reports/acceptance/chromium/html/acceptance-report.html', open: 'never'}],
    ['list'],
    ['junit', {outputFile: 'reports/acceptance/chromium/junit/junit.xml'}],
    ['json', {outputFile: 'reports/acceptance/chromium/json/acceptance-report.json'}],
];
defineConfig.projects= [
    {
        name: 'chromium',
        use: {...devices['Desktop Chrome']},
    }
];

export default defineConfig;