// SPDX-License-Identifier: EUPL-1.2
/*
* Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
* Authors:
*   Luis Aviles
*   victorjoaquin.ruiperez@nunsys.com
*   Fernando Navarro Páez
*/
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import browserslistToEsbuild from 'browserslist-to-esbuild';
import fs from 'fs';
import path from 'path';
import type { IncomingMessage, ServerResponse } from 'http';
import { fileURLToPath } from 'node:url';
import { peers } from '../extensions/toolkit/peers.mjs';
import { nativePeers } from '../extensions/toolkit/native-peers.mjs';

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

const nativeRoot = fileURLToPath(new URL('./src/', import.meta.url));
const nativeTargets = Object.fromEntries(
  Object.entries(nativePeers).map(([source, name]) => [`@pv-private/${name}`, path.join(nativeRoot, source)]),
);
const allPeers = { ...peers, ...Object.fromEntries(Object.keys(nativeTargets).map((id) => [id, id.split('/')[1]])) };
const peerEntries = Object.fromEntries(
  Object.entries(allPeers).map(([id, name]) => [`pv-peer/${name}`, `pv-extension-peer:${id}`]),
);

function extensionPeers(): Plugin {
  const prefix = 'pv-extension-peer:';
  return {
    name: 'pv-extension-peers',
    apply: 'build',
    resolveId(id) {
      if (id.startsWith(prefix)) return `\0${id}`;
      return undefined;
    },
    load(id) {
      if (!id.startsWith(`\0${prefix}`)) return undefined;
      const peer = id.slice(prefix.length + 1);
      const target = peer === '@ldt-pv/extension-host'
        ? fileURLToPath(new URL('./src/extensions/host.ts', import.meta.url))
        : nativeTargets[peer] ?? peer;
      const commonJsExports: Record<string, string> = {
        react: 'Children, Component, Fragment, StrictMode, Suspense, cloneElement, createContext, createElement, forwardRef, isValidElement, lazy, memo, startTransition, use, useCallback, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, useTransition',
        'react/jsx-runtime': 'Fragment, jsx, jsxs',
        'react-dom': 'createPortal, flushSync, unstable_batchedUpdates',
      };
      if (commonJsExports[peer]) {
        return `import peer from ${JSON.stringify(target)};
          export const { ${commonJsExports[peer]} } = peer;
          export default peer;`;
      }
      const defaultExport = /^@mui\/material\/[A-Z]/.test(peer) || peer === '@mui/icons-material/ExpandMore';
      return `export * from ${JSON.stringify(target)};
        ${defaultExport ? `export { default } from ${JSON.stringify(target)};` : ''}`;
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localConfig404(), extensionPeers()],
  mode: 'production',
  resolve: {
    alias: process.env.PV_MODULAR_BUILD === '1' ? [{
      find: './extensions/legacyRoutes',
      replacement: fileURLToPath(new URL('./src/extensions/noLegacyRoutes.ts', import.meta.url)),
    }] : [],
  },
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
      input: { app: fileURLToPath(new URL('./index.html', import.meta.url)), ...peerEntries },
      preserveEntrySignatures: 'strict',
      output: {
        entryFileNames: (entry) => entry.name.startsWith('pv-peer/')
          ? 'assets/[name].js'
          : 'assets/[name]-[hash].js',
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
