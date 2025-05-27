import * as oldConfig from './frontend/playwright.config'
import {devices} from "@playwright/test";

const defineConfig = oldConfig.default;
defineConfig.reporter = [
    ['html', {outputFolder: 'reports/acceptance/firefox/html/acceptance-report.html', open: 'never'}],
    ['list'],
    ['junit', {outputFile: 'reports/acceptance/firefox/junit/junit.xml'}],
    ['json', {outputFile: 'reports/acceptance/firefox/json/acceptance-report.json'}],
];
defineConfig.projects= [
    {
        name: 'firefox',
        use: {...devices['Desktop Firefox']},
    }
];

export default defineConfig;