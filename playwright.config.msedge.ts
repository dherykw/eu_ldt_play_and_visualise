import * as oldConfig from './frontend/playwright.config'
import {devices} from "@playwright/test";

const defineConfig = oldConfig.default;
defineConfig.reporter = [
    ['html', {outputFolder: 'reports/acceptance/msedge/html/acceptance-report.html', open: 'never'}],
    ['list'],
    ['junit', {outputFile: 'reports/acceptance/msedge/junit/junit.xml'}],
    ['json', {outputFile: 'reports/acceptance/msedge/json/acceptance-report.json'}],
];
defineConfig.projects= [
    {
        name: 'msedge',
        use: {...devices['Desktop Edge'], channel: 'msedge'},
    }
];

export default defineConfig;

