// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Luis Aviles
*   victorjoaquin.ruiperez@nunsys.com
*   Fernando Navarro Páez
*/
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import browserslistToEsbuild from 'browserslist-to-esbuild';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: browserslistToEsbuild(),
  }
});
