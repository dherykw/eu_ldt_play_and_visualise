// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Fernando Navarro Páez
*   Luis Aviles
*   Anthony Leon
*   Adriel García Díaz
*/
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    coverage: {
      reporter: ['text', 'lcov', 'cobertura', 'html'],
      reportsDirectory: 'coverage',
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['node_modules/**', 'dist/**', '**/*.d.ts', 'src/**/*.test.ts'],
    },
  },
});
