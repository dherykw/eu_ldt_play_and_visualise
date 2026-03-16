// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Luis Aviles
*   victorjoaquin.ruiperez@nunsys.com
*   Fernando Navarro Páez
*/
import react from '@vitejs/plugin-react';
import { defineConfig, type ViteDevServer } from 'vite';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';

function localConfig404() {
  return {
    name: 'return-404-for-missing-local-config',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: () => void) => {
        if (req.url === '/setup.local.json') {
          const filePath = path.resolve(process.cwd(), 'public/setup.local.json');
          if (!fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('File not found: setup.local.json');
            return;
          }
        }
        next();
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localConfig404()],
  mode: 'production',
  optimizeDeps: {
    esbuildOptions: {
      target: browserslistToEsbuild(),
    },
  },
  esbuild: {
    target: browserslistToEsbuild(),
  },
  build: {
    target: browserslistToEsbuild(),
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('chart.js') || id.includes('react-chartjs-2')) {
              return 'charts';
            }

            if (id.includes('@mui/x')) {
              return 'mui-x';
            }

            if (id.includes('@mui/') || id.includes('@emotion/')) {
              return 'mui';
            }

            if (id.includes('maplibre-gl') || id.includes('@babylonjs')) {
              return;
            }

            return 'core';
          }
        },
      },
    },
  }
});
