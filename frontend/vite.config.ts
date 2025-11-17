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
import type { NextFunction } from 'connect';

function localConfig404() {
  return {
    name: 'return-404-for-missing-local-config',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req: IncomingMessage, res: ServerResponse, next: NextFunction) => {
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
  build: {
    target: browserslistToEsbuild(),
  }
});
