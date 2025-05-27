import * as oldConfig from './frontend/playwright.config'
import {devices} from "@playwright/test";

const defineConfig = oldConfig.default;
defineConfig.reporter = [
    ['html', {outputFolder: 'reports/acceptance/webkit/html/acceptance-report.html', open: 'never'}],
    ['list'],
    ['junit', {outputFile: 'reports/acceptance/webkit/junit/junit.xml'}],
    ['json', {outputFile: 'reports/acceptance/webkit/json/acceptance-report.json'}],
];
defineConfig.projects= [
    {
        name: 'webkit',
        use: {...devices['Desktop Safari']},
    }
];

export default defineConfig;