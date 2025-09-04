import { defineConfig } from '@playwright/test';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: `${__dirname}/acceptance/.env` });

export default defineConfig({
  testDir: `${__dirname}/API_tests`,
  timeout: 30000,

  fullyParallel: true,
  retries: 0,
  workers: process.env.CI ? 1 : 4,
  reporter: process.env.CI ? [['junit', { outputFile: `${__dirname}/reports/api/junit-api-report.xml` }], ['list']] : [['html', { outputFolder: `${__dirname}/reports/api/html`, open: 'never' }], ['list']],
  use: {
    // No browser needed for API testing;
  },
});
